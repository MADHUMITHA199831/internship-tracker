const facultyModel = require('../models/facultyModel');
const studentModel = require('../models/studentModel');
const internshipModel = require('../models/internshipModel');
const dailyLogModel = require('../models/dailyLogModel');
const weeklyReportModel = require('../models/weeklyReportModel');
const finalReportModel = require('../models/finalReportModel');
const attendanceModel = require('../models/attendanceModel');
const evaluationModel = require('../models/evaluationModel');
const messageModel = require('../models/messageModel');
const notificationModel = require('../models/notificationModel');
const { asyncHandler, success, fail, getPagination } = require('../utils/helpers');
const { recordAudit } = require('../middleware/audit');
const { sendApprovalEmail, sendRejectionEmail } = require('../services/emailService');

async function requireFacultyProfile(req, res) {
  const profile = await facultyModel.findByUserId(req.user.id);
  if (!profile) {
    fail(res, 404, 'Faculty profile not found.');
    return null;
  }
  return profile;
}

// Confirms the internship's student is guided by the logged-in faculty member.
async function requireGuidedInternship(req, res, facultyProfile) {
  const internship = await internshipModel.findById(req.params.internshipId);
  if (!internship) { fail(res, 404, 'Internship not found.'); return null; }
  const student = await studentModel.findById(internship.student_id);
  if (!student || student.faculty_guide_id !== facultyProfile.id) {
    fail(res, 403, 'This student is not assigned to you.');
    return null;
  }
  return internship;
}

// GET /api/faculty/me
exports.getMyProfile = asyncHandler(async (req, res) => {
  const profile = await requireFacultyProfile(req, res);
  if (!profile) return;
  return success(res, 200, 'Profile fetched.', profile);
});

// GET /api/faculty/students
exports.listAssignedStudents = asyncHandler(async (req, res) => {
  const profile = await requireFacultyProfile(req, res);
  if (!profile) return;
  const rows = await facultyModel.getAssignedStudents(profile.id);
  return success(res, 200, 'Assigned students fetched.', rows);
});

// GET /api/faculty/internships
exports.listGuidedInternships = asyncHandler(async (req, res) => {
  const profile = await requireFacultyProfile(req, res);
  if (!profile) return;
  const { page, limit, offset } = getPagination(req);
  const { rows, total } = await internshipModel.list({ facultyGuideId: profile.id, status: req.query.status, limit, offset });
  return success(res, 200, 'Guided internships fetched.', rows, { page, limit, total });
});

// PATCH /api/faculty/internships/:internshipId/approve
exports.approveInternship = asyncHandler(async (req, res) => {
  const profile = await requireFacultyProfile(req, res);
  if (!profile) return;
  const internship = await requireGuidedInternship(req, res, profile);
  if (!internship) return;

  await internshipModel.approve(internship.id, req.user.id);
  await studentModel.updatePlacementStatus(internship.student_id, 'ongoing');
  await notificationModel.create({
    userId: (await studentModel.findById(internship.student_id)).user_id,
    title: 'Internship Approved',
    message: `Your internship at ${internship.company_name} has been approved.`,
    type: 'success'
  });
  await sendApprovalEmail(internship.student_email, internship.student_name, internship.company_name, internship.role_title);

  recordAudit(req, 'faculty.internship.approve', 'internship', internship.id);
  return success(res, 200, 'Internship approved.');
});

// PATCH /api/faculty/internships/:internshipId/reject
exports.rejectInternship = asyncHandler(async (req, res) => {
  const profile = await requireFacultyProfile(req, res);
  if (!profile) return;
  const internship = await requireGuidedInternship(req, res, profile);
  if (!internship) return;
  const { reason } = req.body;

  await internshipModel.reject(internship.id, req.user.id, reason);
  await studentModel.updatePlacementStatus(internship.student_id, 'rejected');
  await notificationModel.create({
    userId: (await studentModel.findById(internship.student_id)).user_id,
    title: 'Internship Rejected',
    message: `Your internship application at ${internship.company_name} was rejected.`,
    type: 'error'
  });
  await sendRejectionEmail(internship.student_email, internship.student_name, internship.company_name, internship.role_title, reason);

  recordAudit(req, 'faculty.internship.reject', 'internship', internship.id, { reason });
  return success(res, 200, 'Internship rejected.');
});

// GET /api/faculty/internships/:internshipId/logs
exports.viewDailyLogs = asyncHandler(async (req, res) => {
  const profile = await requireFacultyProfile(req, res);
  if (!profile) return;
  const internship = await requireGuidedInternship(req, res, profile);
  if (!internship) return;
  const rows = await dailyLogModel.listByInternship(internship.id);
  return success(res, 200, 'Daily logs fetched.', rows);
});

// GET /api/faculty/weekly-reports/pending
exports.listPendingWeeklyReports = asyncHandler(async (req, res) => {
  const profile = await requireFacultyProfile(req, res);
  if (!profile) return;
  const rows = await weeklyReportModel.listPendingByFaculty(profile.id);
  return success(res, 200, 'Pending weekly reports fetched.', rows);
});

// PATCH /api/faculty/weekly-reports/:reportId/review
exports.reviewWeeklyReport = asyncHandler(async (req, res) => {
  const profile = await requireFacultyProfile(req, res);
  if (!profile) return;
  const { status, facultyRemarks } = req.body;

  const report = await weeklyReportModel.findById(req.params.reportId);
  if (!report) return fail(res, 404, 'Weekly report not found.');
  const internship = await internshipModel.findById(report.internship_id);
  const student = await studentModel.findById(internship.student_id);
  if (!student || student.faculty_guide_id !== profile.id) return fail(res, 403, 'Not your assigned student.');

  await weeklyReportModel.review(report.id, { status, facultyRemarks, reviewerId: req.user.id });
  recordAudit(req, 'faculty.weeklyreport.review', 'weekly_report', report.id, { status });
  return success(res, 200, 'Weekly report reviewed.');
});

// GET /api/faculty/final-reports/pending
exports.listPendingFinalReports = asyncHandler(async (req, res) => {
  const profile = await requireFacultyProfile(req, res);
  if (!profile) return;
  const rows = await finalReportModel.listPendingByFaculty(profile.id);
  return success(res, 200, 'Pending final reports fetched.', rows);
});

// PATCH /api/faculty/final-reports/:reportId/review
exports.reviewFinalReport = asyncHandler(async (req, res) => {
  const profile = await requireFacultyProfile(req, res);
  if (!profile) return;
  const { status, facultyRemarks, marks } = req.body;

  const report = await finalReportModel.findById(req.params.reportId);
  if (!report) return fail(res, 404, 'Final report not found.');
  const internshipForReport = await internshipModel.findById(report.internship_id);
  if (!internshipForReport) return fail(res, 404, 'Related internship not found.');
  const student = await studentModel.findById(internshipForReport.student_id);
  if (!student || student.faculty_guide_id !== profile.id) return fail(res, 403, 'Not your assigned student.');

  await finalReportModel.review(req.params.reportId, { status, facultyRemarks, marks, reviewerId: req.user.id });
  recordAudit(req, 'faculty.finalreport.review', 'final_report', req.params.reportId, { status });
  return success(res, 200, 'Final report reviewed.');
});

// POST /api/faculty/internships/:internshipId/attendance
exports.markAttendance = asyncHandler(async (req, res) => {
  const profile = await requireFacultyProfile(req, res);
  if (!profile) return;
  const internship = await requireGuidedInternship(req, res, profile);
  if (!internship) return;
  const { attendanceDate, status } = req.body;

  await attendanceModel.mark({ internshipId: internship.id, attendanceDate, status, markedBy: req.user.id });
  recordAudit(req, 'faculty.attendance.mark', 'internship', internship.id, { attendanceDate, status });
  return success(res, 200, 'Attendance marked.');
});

// GET /api/faculty/internships/:internshipId/attendance
exports.viewAttendance = asyncHandler(async (req, res) => {
  const profile = await requireFacultyProfile(req, res);
  if (!profile) return;
  const internship = await requireGuidedInternship(req, res, profile);
  if (!internship) return;
  const rows = await attendanceModel.listByInternship(internship.id, req.query);
  const summary = await attendanceModel.summary(internship.id);
  return success(res, 200, 'Attendance fetched.', { rows, summary });
});

// PUT /api/faculty/internships/:internshipId/evaluation
exports.setEvaluation = asyncHandler(async (req, res) => {
  const profile = await requireFacultyProfile(req, res);
  if (!profile) return;
  const internship = await requireGuidedInternship(req, res, profile);
  if (!internship) return;
  const { punctualityMarks, technicalMarks, communicationMarks, reportMarks, remarks } = req.body;

  await evaluationModel.upsert({
    internshipId: internship.id, facultyId: profile.id,
    punctualityMarks, technicalMarks, communicationMarks, reportMarks, remarks
  });
  recordAudit(req, 'faculty.evaluation.set', 'internship', internship.id);
  return success(res, 200, 'Evaluation saved.');
});

// GET /api/faculty/chat/:studentUserId
exports.getConversation = asyncHandler(async (req, res) => {
  const rows = await messageModel.conversation(req.user.id, req.params.studentUserId);
  await messageModel.markConversationRead(req.user.id, req.params.studentUserId);
  return success(res, 200, 'Conversation fetched.', rows);
});

// POST /api/faculty/chat/:studentUserId
exports.sendMessage = asyncHandler(async (req, res) => {
  const { message } = req.body;
  const id = await messageModel.send({ senderId: req.user.id, receiverId: req.params.studentUserId, message });
  await notificationModel.create({
    userId: req.params.studentUserId,
    title: 'New message from your faculty guide',
    message: message.slice(0, 200),
    type: 'info'
  });
  return success(res, 201, 'Message sent.', { id });
});
