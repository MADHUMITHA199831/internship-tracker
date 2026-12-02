const path = require('path');
const studentModel = require('../models/studentModel');
const userModel = require('../models/userModel');
const driveModel = require('../models/driveModel');
const internshipModel = require('../models/internshipModel');
const dailyLogModel = require('../models/dailyLogModel');
const weeklyReportModel = require('../models/weeklyReportModel');
const finalReportModel = require('../models/finalReportModel');
const attendanceModel = require('../models/attendanceModel');
const evaluationModel = require('../models/evaluationModel');
const documentModel = require('../models/documentModel');
const notificationModel = require('../models/notificationModel');
const { asyncHandler, success, fail, getPagination, computeSkillMatchScore, computeResumeScore } = require('../utils/helpers');
const { recordAudit } = require('../middleware/audit');

// Resolves the students.id row for the logged-in user, or 404s.
async function requireStudentProfile(req, res) {
  const profile = await studentModel.findByUserId(req.user.id);
  if (!profile) {
    fail(res, 404, 'Student profile not found.');
    return null;
  }
  return profile;
}

// GET /api/students/me
exports.getMyProfile = asyncHandler(async (req, res) => {
  const profile = await requireStudentProfile(req, res);
  if (!profile) return;
  return success(res, 200, 'Profile fetched.', profile);
});

// PUT /api/students/me
exports.updateMyProfile = asyncHandler(async (req, res) => {
  const profile = await requireStudentProfile(req, res);
  if (!profile) return;
  const { name, phone, skills, cgpa, yearOfStudy } = req.body;

  await userModel.updateProfile(req.user.id, { name, phone });
  await studentModel.updateProfile(profile.id, { skills, cgpa, yearOfStudy });

  recordAudit(req, 'student.profile.update', 'student', profile.id);
  const updated = await studentModel.findByUserId(req.user.id);
  return success(res, 200, 'Profile updated.', updated);
});

// POST /api/students/me/photo  (multipart, field name "photo")
exports.uploadPhoto = asyncHandler(async (req, res) => {
  if (!req.file) return fail(res, 400, 'No photo file uploaded.');
  const relativePath = path.join('photos', req.file.filename).replace(/\\/g, '/');
  await userModel.updateProfile(req.user.id, { photo: relativePath });
  recordAudit(req, 'student.photo.upload', 'user', req.user.id);
  return success(res, 200, 'Photo uploaded.', { path: relativePath });
});

// POST /api/students/me/resume  (multipart, field name "resume")
exports.uploadResume = asyncHandler(async (req, res) => {
  const profile = await requireStudentProfile(req, res);
  if (!profile) return;
  if (!req.file) return fail(res, 400, 'No resume file uploaded.');

  const relativePath = path.join('resumes', req.file.filename).replace(/\\/g, '/');
  await studentModel.updateProfile(profile.id, { resume: relativePath });
  await documentModel.record({ studentId: profile.id, docType: 'resume', fileName: req.file.originalname, filePath: relativePath });

  recordAudit(req, 'student.resume.upload', 'student', profile.id);
  return success(res, 200, 'Resume uploaded.', { path: relativePath });
});

// GET /api/students/me/resume-score — heuristic, explainable score (not ML)
exports.getResumeScore = asyncHandler(async (req, res) => {
  const { resumeText } = req.query;
  if (!resumeText) return fail(res, 400, 'Provide resumeText as a query param to score.');
  const score = computeResumeScore(resumeText);
  return success(res, 200, 'Resume score computed.', { score });
});

// GET /api/students/drives — open drives with an AI-style skill-match % per drive
exports.listRecommendedDrives = asyncHandler(async (req, res) => {
  const profile = await requireStudentProfile(req, res);
  if (!profile) return;
  const { page, limit, offset } = getPagination(req);

  const { rows, total } = await driveModel.list({ status: 'open', departmentId: profile.department_id, limit, offset });
  const withScores = rows
    .map((drive) => ({
      ...drive,
      match_score: computeSkillMatchScore(profile.skills || '', drive.required_skills || ''),
      eligible_cgpa: profile.cgpa === null || Number(profile.cgpa) >= Number(drive.min_cgpa)
    }))
    .sort((a, b) => b.match_score - a.match_score);

  return success(res, 200, 'Recommended drives fetched.', withScores, { page, limit, total });
});

// POST /api/students/internships/apply
exports.applyToDrive = asyncHandler(async (req, res) => {
  const profile = await requireStudentProfile(req, res);
  if (!profile) return;
  const { driveId } = req.body;

  const drive = await driveModel.findById(driveId);
  if (!drive) return fail(res, 404, 'Internship drive not found.');
  if (drive.status !== 'open') return fail(res, 400, 'This drive is no longer accepting applications.');

  const internshipId = await internshipModel.create({
    studentId: profile.id,
    driveId: drive.id,
    companyId: drive.company_id,
    roleTitle: drive.title,
    packageAmount: drive.package_amount,
    mode: drive.mode
  });

  await studentModel.updatePlacementStatus(profile.id, 'applied');
  recordAudit(req, 'student.internship.apply', 'internship', internshipId, { driveId });

  const created = await internshipModel.findById(internshipId);
  return success(res, 201, 'Application submitted.', created);
});

// GET /api/students/internships
exports.listMyInternships = asyncHandler(async (req, res) => {
  const profile = await requireStudentProfile(req, res);
  if (!profile) return;
  const rows = await internshipModel.findByStudentId(profile.id);
  return success(res, 200, 'Internships fetched.', rows);
});

// Ensures the requested internship belongs to the logged-in student; returns it or 403/404s.
async function requireOwnInternship(req, res) {
  const profile = await studentModel.findByUserId(req.user.id);
  const internship = await internshipModel.findById(req.params.internshipId);
  if (!internship) { fail(res, 404, 'Internship not found.'); return null; }
  if (!profile || internship.student_id !== profile.id) { fail(res, 403, 'Not your internship record.'); return null; }
  return internship;
}

// POST /api/students/internships/:internshipId/logs
exports.addDailyLog = asyncHandler(async (req, res) => {
  const internship = await requireOwnInternship(req, res);
  if (!internship) return;
  const { logDate, workDescription, hoursSpent } = req.body;

  const logId = await dailyLogModel.create({ internshipId: internship.id, logDate, workDescription, hoursSpent });
  recordAudit(req, 'student.dailylog.create', 'internship', internship.id);
  return success(res, 201, 'Daily log recorded.', { id: logId });
});

// GET /api/students/internships/:internshipId/logs
exports.listDailyLogs = asyncHandler(async (req, res) => {
  const internship = await requireOwnInternship(req, res);
  if (!internship) return;
  const logs = await dailyLogModel.listByInternship(internship.id);
  return success(res, 200, 'Daily logs fetched.', logs);
});

// POST /api/students/internships/:internshipId/weekly-reports  (multipart, field "report")
exports.submitWeeklyReport = asyncHandler(async (req, res) => {
  const internship = await requireOwnInternship(req, res);
  if (!internship) return;
  const { weekNumber, summary } = req.body;
  const filePath = req.file ? path.join('reports', req.file.filename).replace(/\\/g, '/') : null;

  const id = await weeklyReportModel.create({ internshipId: internship.id, weekNumber, summary, filePath });
  if (filePath) {
    const profile = await studentModel.findByUserId(req.user.id);
    await documentModel.record({ studentId: profile.id, docType: 'weekly_report', fileName: req.file.originalname, filePath });
  }
  recordAudit(req, 'student.weeklyreport.submit', 'internship', internship.id, { weekNumber });
  return success(res, 201, 'Weekly report submitted.', { id });
});

// GET /api/students/internships/:internshipId/weekly-reports
exports.listWeeklyReports = asyncHandler(async (req, res) => {
  const internship = await requireOwnInternship(req, res);
  if (!internship) return;
  const rows = await weeklyReportModel.listByInternship(internship.id);
  return success(res, 200, 'Weekly reports fetched.', rows);
});

// POST /api/students/internships/:internshipId/final-report  (multipart, field "report")
exports.submitFinalReport = asyncHandler(async (req, res) => {
  const internship = await requireOwnInternship(req, res);
  if (!internship) return;
  const { title, summary } = req.body;
  const filePath = req.file ? path.join('reports', req.file.filename).replace(/\\/g, '/') : null;

  const id = await finalReportModel.create({ internshipId: internship.id, title, summary, filePath });
  if (filePath) {
    const profile = await studentModel.findByUserId(req.user.id);
    await documentModel.record({ studentId: profile.id, docType: 'final_report', fileName: req.file.originalname, filePath });
  }
  recordAudit(req, 'student.finalreport.submit', 'internship', internship.id);
  return success(res, 201, 'Final report submitted.', { id });
});

// POST /api/students/internships/:internshipId/offer-letter  (multipart, field "file")
exports.uploadOfferLetter = asyncHandler(async (req, res) => {
  const internship = await requireOwnInternship(req, res);
  if (!internship) return;
  if (!req.file) return fail(res, 400, 'No file uploaded.');
  const filePath = path.join('offer_letters', req.file.filename).replace(/\\/g, '/');

  await internshipModel.setDocument(internship.id, 'offer_letter', filePath);
  const profile = await studentModel.findByUserId(req.user.id);
  await documentModel.record({ studentId: profile.id, docType: 'offer_letter', fileName: req.file.originalname, filePath });

  recordAudit(req, 'student.offerletter.upload', 'internship', internship.id);
  return success(res, 200, 'Offer letter uploaded.', { path: filePath });
});

// POST /api/students/internships/:internshipId/completion-certificate  (multipart, field "file")
exports.uploadCompletionCertificate = asyncHandler(async (req, res) => {
  const internship = await requireOwnInternship(req, res);
  if (!internship) return;
  if (!req.file) return fail(res, 400, 'No file uploaded.');
  const filePath = path.join('certificates', req.file.filename).replace(/\\/g, '/');

  await internshipModel.setDocument(internship.id, 'completion_certificate', filePath);
  const profile = await studentModel.findByUserId(req.user.id);
  await documentModel.record({ studentId: profile.id, docType: 'completion_certificate', fileName: req.file.originalname, filePath });

  recordAudit(req, 'student.certificate.upload', 'internship', internship.id);
  return success(res, 200, 'Completion certificate uploaded.', { path: filePath });
});

// GET /api/students/internships/:internshipId/attendance
exports.getMyAttendance = asyncHandler(async (req, res) => {
  const internship = await requireOwnInternship(req, res);
  if (!internship) return;
  const rows = await attendanceModel.listByInternship(internship.id, req.query);
  const summary = await attendanceModel.summary(internship.id);
  return success(res, 200, 'Attendance fetched.', { rows, summary });
});

// GET /api/students/internships/:internshipId/evaluation
exports.getMyEvaluation = asyncHandler(async (req, res) => {
  const internship = await requireOwnInternship(req, res);
  if (!internship) return;
  const evaluation = await evaluationModel.findByInternship(internship.id);
  return success(res, 200, 'Evaluation fetched.', evaluation);
});

// GET /api/students/me/documents
exports.listMyDocuments = asyncHandler(async (req, res) => {
  const profile = await requireStudentProfile(req, res);
  if (!profile) return;
  const rows = await documentModel.listByStudent(profile.id);
  return success(res, 200, 'Documents fetched.', rows);
});

// GET /api/students/me/notifications
exports.listMyNotifications = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req);
  const rows = await notificationModel.listByUser(req.user.id, { unreadOnly: req.query.unreadOnly === 'true', limit, offset });
  const unreadCount = await notificationModel.unreadCount(req.user.id);
  return success(res, 200, 'Notifications fetched.', rows, { page, limit, unreadCount });
});

// PATCH /api/students/me/notifications/:id/read
exports.markNotificationRead = asyncHandler(async (req, res) => {
  await notificationModel.markRead(req.params.id, req.user.id);
  return success(res, 200, 'Notification marked as read.');
});
