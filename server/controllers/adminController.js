const bcrypt = require('bcrypt');
const userModel = require('../models/userModel');
const studentModel = require('../models/studentModel');
const facultyModel = require('../models/facultyModel');
const departmentModel = require('../models/departmentModel');
const companyModel = require('../models/companyModel');
const driveModel = require('../models/driveModel');
const internshipModel = require('../models/internshipModel');
const documentModel = require('../models/documentModel');
const notificationModel = require('../models/notificationModel');
const announcementModel = require('../models/announcementModel');
const auditModel = require('../models/auditModel');
const { asyncHandler, success, fail, getPagination } = require('../utils/helpers');
const { recordAudit } = require('../middleware/audit');
const { sendApprovalEmail, sendRejectionEmail, sendGenericNotification } = require('../services/emailService');
const { buildExcel, streamPdfTable } = require('../services/reportService');

/* ---------------------------- Dashboard / Statistics ---------------------------- */

// GET /api/admin/dashboard/stats
exports.getDashboardStats = asyncHandler(async (req, res) => {
  const [studentCount, facultyCount, companyCount, openDrives, byStatus, byDepartment, byMonth] = await Promise.all([
    studentModel.countAll(),
    facultyModel.countAll(),
    companyModel.countAll(),
    driveModel.countOpen(),
    internshipModel.countByStatus(),
    studentModel.countByDepartment(),
    internshipModel.countByMonth()
  ]);

  return success(res, 200, 'Dashboard statistics fetched.', {
    studentCount,
    facultyCount,
    companyCount,
    openDrives,
    internshipsByStatus: byStatus,
    studentsByDepartment: byDepartment,
    internshipsByMonth: byMonth
  });
});

/* ---------------------------------- Departments ---------------------------------- */

exports.listDepartments = asyncHandler(async (req, res) => {
  const rows = await departmentModel.list();
  return success(res, 200, 'Departments fetched.', rows);
});

exports.createDepartment = asyncHandler(async (req, res) => {
  const { name, code } = req.body;
  const id = await departmentModel.create({ name, code });
  recordAudit(req, 'admin.department.create', 'department', id);
  return success(res, 201, 'Department created.', { id });
});

exports.updateDepartment = asyncHandler(async (req, res) => {
  const { name, code } = req.body;
  await departmentModel.update(req.params.id, { name, code });
  recordAudit(req, 'admin.department.update', 'department', req.params.id);
  return success(res, 200, 'Department updated.');
});

exports.deleteDepartment = asyncHandler(async (req, res) => {
  await departmentModel.remove(req.params.id);
  recordAudit(req, 'admin.department.delete', 'department', req.params.id);
  return success(res, 200, 'Department deleted.');
});

/* ------------------------------------ Students ------------------------------------ */

exports.listStudents = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req);
  const { rows, total } = await studentModel.list({
    departmentId: req.query.departmentId,
    status: req.query.status,
    search: req.query.search,
    limit,
    offset
  });
  return success(res, 200, 'Students fetched.', rows, { page, limit, total });
});

exports.getStudent = asyncHandler(async (req, res) => {
  const student = await studentModel.findById(req.params.id);
  if (!student) return fail(res, 404, 'Student not found.');
  return success(res, 200, 'Student fetched.', student);
});

exports.assignFacultyGuide = asyncHandler(async (req, res) => {
  const { facultyId } = req.body;
  await studentModel.assignFacultyGuide(req.params.id, facultyId);
  recordAudit(req, 'admin.student.assign_guide', 'student', req.params.id, { facultyId });
  return success(res, 200, 'Faculty guide assigned.');
});

exports.updatePlacementStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  await studentModel.updatePlacementStatus(req.params.id, status);
  recordAudit(req, 'admin.student.placement_status', 'student', req.params.id, { status });
  return success(res, 200, 'Placement status updated.');
});

exports.deleteStudent = asyncHandler(async (req, res) => {
  const student = await studentModel.findById(req.params.id);
  if (!student) return fail(res, 404, 'Student not found.');
  await userModel.remove(student.user_id); // cascades to students row via FK
  recordAudit(req, 'admin.student.delete', 'student', req.params.id);
  return success(res, 200, 'Student deleted.');
});

/* ------------------------------------- Faculty ------------------------------------- */

exports.listFaculty = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req);
  const { rows, total } = await facultyModel.list({ departmentId: req.query.departmentId, search: req.query.search, limit, offset });
  return success(res, 200, 'Faculty fetched.', rows, { page, limit, total });
});

// POST /api/admin/faculty — creates the user account + faculty profile together
exports.createFaculty = asyncHandler(async (req, res) => {
  const { name, email, password, phone, employeeCode, departmentId, designation, maxStudents } = req.body;

  const existing = await userModel.findByEmail(email);
  if (existing) return fail(res, 409, 'An account with this email already exists.');

  const hashedPassword = await bcrypt.hash(password, 10);
  const userId = await userModel.create({ name, email, password: hashedPassword, role: 'faculty', phone });
  const facultyId = await facultyModel.create({ userId, employeeCode, departmentId, designation, maxStudents });

  await sendGenericNotification(email, name, 'Faculty Account Created', 'Your faculty account has been created. You can now log in with your registered email.');
  recordAudit(req, 'admin.faculty.create', 'faculty', facultyId);
  return success(res, 201, 'Faculty account created.', { id: facultyId, userId });
});

exports.updateFaculty = asyncHandler(async (req, res) => {
  const { name, email, password, phone, employeeCode, designation, maxStudents, departmentId } = req.body;
  const faculty = await facultyModel.findById(req.params.id);
  if (!faculty) return fail(res, 404, 'Faculty not found.');

  // If email changed, check for conflict
  if (email && email.toLowerCase() !== faculty.email.toLowerCase()) {
    const existing = await userModel.findByEmail(email);
    if (existing && existing.id !== faculty.user_id) {
      return fail(res, 409, 'An account with this email already exists.');
    }
  }

  // Update user profile fields (name, email, phone)
  await userModel.updateProfile(faculty.user_id, { name, email, phone });

  // Update password if provided
  if (password && password.trim()) {
    const hashedPassword = await bcrypt.hash(password, 10);
    await userModel.updatePassword(faculty.user_id, hashedPassword);
  }

  // Update faculty specific fields
  await facultyModel.update(req.params.id, {
    employeeCode,
    designation,
    maxStudents: maxStudents !== undefined ? Number(maxStudents) : undefined,
    departmentId: departmentId !== undefined ? Number(departmentId) : undefined
  });

  recordAudit(req, 'admin.faculty.update', 'faculty', req.params.id);
  return success(res, 200, 'Faculty updated.');
});

exports.deleteFaculty = asyncHandler(async (req, res) => {
  const faculty = await facultyModel.findById(req.params.id);
  if (!faculty) return fail(res, 404, 'Faculty not found.');
  await userModel.remove(faculty.user_id);
  recordAudit(req, 'admin.faculty.delete', 'faculty', req.params.id);
  return success(res, 200, 'Faculty deleted.');
});

/* ------------------------------------ Companies ------------------------------------ */

exports.listCompanies = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req);
  const { rows, total } = await companyModel.list({ status: req.query.status, search: req.query.search, limit, offset });
  return success(res, 200, 'Companies fetched.', rows, { page, limit, total });
});

exports.createCompany = asyncHandler(async (req, res) => {
  const id = await companyModel.create(req.body);
  recordAudit(req, 'admin.company.create', 'company', id);
  return success(res, 201, 'Company created.', { id });
});

exports.updateCompany = asyncHandler(async (req, res) => {
  await companyModel.update(req.params.id, req.body);
  recordAudit(req, 'admin.company.update', 'company', req.params.id);
  return success(res, 200, 'Company updated.');
});

exports.deleteCompany = asyncHandler(async (req, res) => {
  await companyModel.remove(req.params.id);
  recordAudit(req, 'admin.company.delete', 'company', req.params.id);
  return success(res, 200, 'Company deleted.');
});

/* -------------------------------- Internship Drives -------------------------------- */

exports.listDrives = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req);
  const { rows, total } = await driveModel.list({ status: req.query.status, search: req.query.search, limit, offset });
  return success(res, 200, 'Drives fetched.', rows, { page, limit, total });
});

exports.createDrive = asyncHandler(async (req, res) => {
  const id = await driveModel.create({ ...req.body, createdBy: req.user.id });
  await notificationModel.createForRole({
    role: 'student',
    title: 'New Internship Drive',
    message: `A new drive "${req.body.title}" has been posted.`,
    type: 'info'
  });
  recordAudit(req, 'admin.drive.create', 'internship_drive', id);
  return success(res, 201, 'Internship drive created.', { id });
});

exports.updateDrive = asyncHandler(async (req, res) => {
  await driveModel.update(req.params.id, req.body);
  recordAudit(req, 'admin.drive.update', 'internship_drive', req.params.id);
  return success(res, 200, 'Internship drive updated.');
});

exports.deleteDrive = asyncHandler(async (req, res) => {
  await driveModel.remove(req.params.id);
  recordAudit(req, 'admin.drive.delete', 'internship_drive', req.params.id);
  return success(res, 200, 'Internship drive deleted.');
});

/* -------------------------------------- Internships -------------------------------------- */

exports.listInternships = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req);
  const { rows, total } = await internshipModel.list({
    status: req.query.status,
    companyId: req.query.companyId,
    departmentId: req.query.departmentId,
    search: req.query.search,
    limit,
    offset
  });
  return success(res, 200, 'Internships fetched.', rows, { page, limit, total });
});

exports.approveInternship = asyncHandler(async (req, res) => {
  const internship = await internshipModel.findById(req.params.id);
  if (!internship) return fail(res, 404, 'Internship not found.');

  await internshipModel.approve(internship.id, req.user.id);
  await studentModel.updatePlacementStatus(internship.student_id, 'ongoing');
  await sendApprovalEmail(internship.student_email, internship.student_name, internship.company_name, internship.role_title);
  recordAudit(req, 'admin.internship.approve', 'internship', internship.id);
  return success(res, 200, 'Internship approved.');
});

exports.rejectInternship = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const internship = await internshipModel.findById(req.params.id);
  if (!internship) return fail(res, 404, 'Internship not found.');

  await internshipModel.reject(internship.id, req.user.id, reason);
  await studentModel.updatePlacementStatus(internship.student_id, 'rejected');
  await sendRejectionEmail(internship.student_email, internship.student_name, internship.company_name, internship.role_title, reason);
  recordAudit(req, 'admin.internship.reject', 'internship', internship.id, { reason });
  return success(res, 200, 'Internship rejected.');
});

/* ------------------------------------- Documents ------------------------------------- */

exports.listDocuments = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req);
  const { rows, total } = await documentModel.list({ docType: req.query.docType, search: req.query.search, limit, offset });
  return success(res, 200, 'Documents fetched.', rows, { page, limit, total });
});

exports.deleteDocument = asyncHandler(async (req, res) => {
  await documentModel.remove(req.params.id);
  recordAudit(req, 'admin.document.delete', 'document', req.params.id);
  return success(res, 200, 'Document deleted.');
});

/* ---------------------------------- User Accounts ---------------------------------- */

exports.listUsers = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req);
  const { rows, total } = await userModel.list({ role: req.query.role, search: req.query.search, limit, offset });
  return success(res, 200, 'Users fetched.', rows, { page, limit, total });
});

exports.setUserActive = asyncHandler(async (req, res) => {
  const { isActive } = req.body;
  await userModel.setActive(req.params.id, isActive ? 1 : 0);
  recordAudit(req, 'admin.user.set_active', 'user', req.params.id, { isActive });
  return success(res, 200, `User ${isActive ? 'activated' : 'deactivated'}.`);
});

exports.deleteUser = asyncHandler(async (req, res) => {
  await userModel.remove(req.params.id);
  recordAudit(req, 'admin.user.delete', 'user', req.params.id);
  return success(res, 200, 'User deleted.');
});

/* ------------------------------------ Notifications ------------------------------------ */

exports.sendNotification = asyncHandler(async (req, res) => {
  const { scope, userId, role, title, message, type } = req.body;
  if (scope === 'user') {
    await notificationModel.create({ userId, title, message, type });
  } else if (scope === 'role') {
    await notificationModel.createForRole({ role, title, message, type });
  } else {
    await notificationModel.createForAll({ title, message, type });
  }
  recordAudit(req, 'admin.notification.send', 'notification', null, { scope, userId, role });
  return success(res, 201, 'Notification sent.');
});

/* ------------------------------------ Announcements ------------------------------------ */

exports.listAnnouncements = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req);
  const rows = await announcementModel.listAll({ limit, offset });
  return success(res, 200, 'Announcements fetched.', rows, { page, limit });
});

exports.createAnnouncement = asyncHandler(async (req, res) => {
  const { title, content, targetRole } = req.body;
  const id = await announcementModel.create({ title, content, targetRole, createdBy: req.user.id });
  recordAudit(req, 'admin.announcement.create', 'announcement', id);
  return success(res, 201, 'Announcement created.', { id });
});

exports.deleteAnnouncement = asyncHandler(async (req, res) => {
  await announcementModel.remove(req.params.id);
  recordAudit(req, 'admin.announcement.delete', 'announcement', req.params.id);
  return success(res, 200, 'Announcement deleted.');
});

/* --------------------------------------- Audit Log --------------------------------------- */

exports.listAuditLogs = asyncHandler(async (req, res) => {
  const { limit, offset } = getPagination(req, 50, 200);
  const rows = await auditModel.list({ userId: req.query.userId, action: req.query.action, limit, offset });
  return success(res, 200, 'Audit logs fetched.', rows);
});

/* ----------------------------------------- Reports ----------------------------------------- */

const REPORT_DEFS = {
  student: {
    fetch: () => studentModel.list({ limit: 100000, offset: 0 }).then((r) => r.rows),
    columns: [
      { header: 'Roll No', key: 'roll_no', width: 20 },
      { header: 'Name', key: 'name', width: 25 },
      { header: 'Email', key: 'email', width: 30 },
      { header: 'Department', key: 'department_name', width: 25 },
      { header: 'CGPA', key: 'cgpa', width: 10 },
      { header: 'Faculty Guide', key: 'faculty_guide_name', width: 25 },
      { header: 'Placement Status', key: 'placement_status', width: 18 }
    ],
    title: 'Student Report'
  },
  faculty: {
    fetch: () => facultyModel.list({ limit: 100000, offset: 0 }).then((r) => r.rows),
    columns: [
      { header: 'Employee Code', key: 'employee_code', width: 18 },
      { header: 'Name', key: 'name', width: 25 },
      { header: 'Email', key: 'email', width: 30 },
      { header: 'Department', key: 'department_name', width: 25 },
      { header: 'Designation', key: 'designation', width: 22 },
      { header: 'Max Students', key: 'max_students', width: 14 }
    ],
    title: 'Faculty Report'
  },
  company: {
    fetch: () => companyModel.list({ limit: 100000, offset: 0 }).then((r) => r.rows),
    columns: [
      { header: 'Name', key: 'name', width: 25 },
      { header: 'HR Name', key: 'hr_name', width: 20 },
      { header: 'HR Email', key: 'hr_email', width: 28 },
      { header: 'Location', key: 'location', width: 22 },
      { header: 'Industry', key: 'industry', width: 20 },
      { header: 'Status', key: 'status', width: 14 }
    ],
    title: 'Company Report'
  },
  department: {
    fetch: () => studentModel.countByDepartment(),
    columns: [
      { header: 'Department', key: 'department', width: 30 },
      { header: 'Student Count', key: 'count', width: 18 }
    ],
    title: 'Department Report'
  },
  internship: {
    fetch: () => internshipModel.list({ limit: 100000, offset: 0 }).then((r) => r.rows),
    columns: [
      { header: 'Student', key: 'student_name', width: 25 },
      { header: 'Roll No', key: 'roll_no', width: 18 },
      { header: 'Company', key: 'company_name', width: 25 },
      { header: 'Role', key: 'role_title', width: 25 },
      { header: 'Status', key: 'status', width: 14 },
      { header: 'Package', key: 'package_amount', width: 14 },
      { header: 'Start Date', key: 'start_date', width: 14 },
      { header: 'End Date', key: 'end_date', width: 14 }
    ],
    title: 'Internship Report'
  }
};

// GET /api/admin/reports/:type/excel
exports.exportExcel = asyncHandler(async (req, res) => {
  const def = REPORT_DEFS[req.params.type];
  if (!def) return fail(res, 400, 'Unknown report type.');

  const rows = await def.fetch();
  const buffer = await buildExcel({ sheetName: def.title, columns: def.columns, rows });

  recordAudit(req, 'admin.report.export_excel', 'report', null, { type: req.params.type });
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${req.params.type}-report.xlsx"`);
  res.send(buffer);
});

// GET /api/admin/reports/:type/pdf
exports.exportPdf = asyncHandler(async (req, res) => {
  const def = REPORT_DEFS[req.params.type];
  if (!def) return fail(res, 400, 'Unknown report type.');

  const rows = await def.fetch();
  const pdfColumns = def.columns.map((c) => ({ header: c.header, key: c.key, width: c.width * 7 }));

  recordAudit(req, 'admin.report.export_pdf', 'report', null, { type: req.params.type });
  streamPdfTable(res, { title: def.title, columns: pdfColumns, rows, filename: `${req.params.type}-report.pdf` });
});
