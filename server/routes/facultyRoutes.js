const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const facultyController = require('../controllers/facultyController');

const router = express.Router();

router.use(protect, authorize('faculty'));

router.get('/me', facultyController.getMyProfile);
router.get('/students', facultyController.listAssignedStudents);
router.get('/internships', facultyController.listGuidedInternships);

router.patch('/internships/:internshipId/approve', facultyController.approveInternship);
router.patch(
  '/internships/:internshipId/reject',
  [body('reason').optional().isString().isLength({ max: 500 })],
  validate,
  facultyController.rejectInternship
);

router.get('/internships/:internshipId/logs', facultyController.viewDailyLogs);

router.get('/weekly-reports/pending', facultyController.listPendingWeeklyReports);
router.patch(
  '/weekly-reports/:reportId/review',
  [
    body('status').isIn(['reviewed', 'approved', 'rejected']).withMessage('Invalid status.'),
    body('facultyRemarks').optional().isString().isLength({ max: 1000 })
  ],
  validate,
  facultyController.reviewWeeklyReport
);

router.get('/final-reports/pending', facultyController.listPendingFinalReports);
router.patch(
  '/final-reports/:reportId/review',
  [
    body('status').isIn(['reviewed', 'approved', 'rejected']).withMessage('Invalid status.'),
    body('facultyRemarks').optional().isString().isLength({ max: 1000 }),
    body('marks').optional().isFloat({ min: 0, max: 100 })
  ],
  validate,
  facultyController.reviewFinalReport
);

router.post(
  '/internships/:internshipId/attendance',
  [
    body('attendanceDate').isISO8601().withMessage('A valid date is required.'),
    body('status').isIn(['present', 'absent', 'leave']).withMessage('Invalid attendance status.')
  ],
  validate,
  facultyController.markAttendance
);
router.get('/internships/:internshipId/attendance', facultyController.viewAttendance);

router.put(
  '/internships/:internshipId/evaluation',
  [
    body('punctualityMarks').optional().isFloat({ min: 0, max: 25 }),
    body('technicalMarks').optional().isFloat({ min: 0, max: 25 }),
    body('communicationMarks').optional().isFloat({ min: 0, max: 25 }),
    body('reportMarks').optional().isFloat({ min: 0, max: 25 }),
    body('remarks').optional().isString().isLength({ max: 1000 })
  ],
  validate,
  facultyController.setEvaluation
);

router.get('/chat/:studentUserId', facultyController.getConversation);
router.post(
  '/chat/:studentUserId',
  [body('message').trim().notEmpty().withMessage('Message cannot be empty.')],
  validate,
  facultyController.sendMessage
);

module.exports = router;
