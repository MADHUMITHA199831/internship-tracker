const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { buildUploader } = require('../config/multer');
const studentController = require('../controllers/studentController');

const router = express.Router();

router.use(protect, authorize('student'));

router.get('/me', studentController.getMyProfile);
router.put(
  '/me',
  [
    body('phone').optional().isMobilePhone(),
    body('skills').optional().isString(),
    body('cgpa').optional().isFloat({ min: 0, max: 10 }),
    body('yearOfStudy').optional().isInt({ min: 1, max: 6 })
  ],
  validate,
  studentController.updateMyProfile
);

router.post('/me/photo', buildUploader('photo').single('photo'), studentController.uploadPhoto);
router.post('/me/resume', buildUploader('resume').single('resume'), studentController.uploadResume);
router.get('/me/resume-score', studentController.getResumeScore);
router.get('/me/documents', studentController.listMyDocuments);
router.get('/me/notifications', studentController.listMyNotifications);
router.patch('/me/notifications/:id/read', studentController.markNotificationRead);

router.get('/drives', studentController.listRecommendedDrives);

router.post(
  '/internships/apply',
  [body('driveId').isInt({ min: 1 }).withMessage('A valid drive is required.')],
  validate,
  studentController.applyToDrive
);
router.get('/internships', studentController.listMyInternships);

router.post(
  '/internships/:internshipId/logs',
  [
    body('logDate').isISO8601().withMessage('A valid log date is required.'),
    body('workDescription').trim().notEmpty().withMessage('Work description is required.'),
    body('hoursSpent').optional().isFloat({ min: 0, max: 24 })
  ],
  validate,
  studentController.addDailyLog
);
router.get('/internships/:internshipId/logs', studentController.listDailyLogs);

router.post(
  '/internships/:internshipId/weekly-reports',
  buildUploader('weekly_report').single('report'),
  [
    body('weekNumber').isInt({ min: 1 }).withMessage('A valid week number is required.'),
    body('summary').trim().notEmpty().withMessage('Summary is required.')
  ],
  validate,
  studentController.submitWeeklyReport
);
router.get('/internships/:internshipId/weekly-reports', studentController.listWeeklyReports);

router.post(
  '/internships/:internshipId/final-report',
  buildUploader('final_report').single('report'),
  [
    body('title').trim().notEmpty().withMessage('Title is required.'),
    body('summary').trim().notEmpty().withMessage('Summary is required.')
  ],
  validate,
  studentController.submitFinalReport
);

router.post(
  '/internships/:internshipId/offer-letter',
  buildUploader('offer_letter').single('file'),
  studentController.uploadOfferLetter
);
router.post(
  '/internships/:internshipId/completion-certificate',
  buildUploader('completion_certificate').single('file'),
  studentController.uploadCompletionCertificate
);

router.get('/internships/:internshipId/attendance', studentController.getMyAttendance);
router.get('/internships/:internshipId/evaluation', studentController.getMyEvaluation);

module.exports = router;
