const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const adminController = require('../controllers/adminController');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/dashboard/stats', adminController.getDashboardStats);

/* Departments */
router.get('/departments', adminController.listDepartments);
router.post(
  '/departments',
  [body('name').trim().notEmpty(), body('code').trim().notEmpty()],
  validate,
  adminController.createDepartment
);
router.put('/departments/:id', [body('name').trim().notEmpty(), body('code').trim().notEmpty()], validate, adminController.updateDepartment);
router.delete('/departments/:id', adminController.deleteDepartment);

/* Students */
router.get('/students', adminController.listStudents);
router.get('/students/:id', adminController.getStudent);
router.patch('/students/:id/assign-guide', [body('facultyId').isInt({ min: 1 })], validate, adminController.assignFacultyGuide);
router.patch(
  '/students/:id/placement-status',
  [body('status').isIn(['not_started', 'applied', 'ongoing', 'completed', 'rejected'])],
  validate,
  adminController.updatePlacementStatus
);
router.delete('/students/:id', adminController.deleteStudent);

/* Faculty */
router.get('/faculty', adminController.listFaculty);
router.post(
  '/faculty',
  [
    body('name').trim().notEmpty(),
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }).matches(/\d/),
    body('employeeCode').trim().notEmpty(),
    body('departmentId').isInt({ min: 1 })
  ],
  validate,
  adminController.createFaculty
);
router.put('/faculty/:id', adminController.updateFaculty);
router.delete('/faculty/:id', adminController.deleteFaculty);

/* Companies */
router.get('/companies', adminController.listCompanies);
router.post('/companies', [body('name').trim().notEmpty()], validate, adminController.createCompany);
router.put('/companies/:id', adminController.updateCompany);
router.delete('/companies/:id', adminController.deleteCompany);

/* Internship Drives */
router.get('/drives', adminController.listDrives);
router.post(
  '/drives',
  [
    body('companyId').isInt({ min: 1 }),
    body('title').trim().notEmpty(),
    body('mode').optional().isIn(['online', 'offline', 'hybrid'])
  ],
  validate,
  adminController.createDrive
);
router.put('/drives/:id', adminController.updateDrive);
router.delete('/drives/:id', adminController.deleteDrive);

/* Internships (approve/reject/view) */
router.get('/internships', adminController.listInternships);
router.patch('/internships/:id/approve', adminController.approveInternship);
router.patch('/internships/:id/reject', [body('reason').optional().isString().isLength({ max: 500 })], validate, adminController.rejectInternship);

/* Documents */
router.get('/documents', adminController.listDocuments);
router.delete('/documents/:id', adminController.deleteDocument);

/* User accounts */
router.get('/users', adminController.listUsers);
router.patch('/users/:id/active', [body('isActive').isBoolean()], validate, adminController.setUserActive);
router.delete('/users/:id', adminController.deleteUser);

/* Notifications */
router.post(
  '/notifications',
  [
    body('scope').isIn(['user', 'role', 'all']),
    body('title').trim().notEmpty(),
    body('message').trim().notEmpty(),
    body('type').optional().isIn(['info', 'success', 'warning', 'error'])
  ],
  validate,
  adminController.sendNotification
);

/* Announcements */
router.get('/announcements', adminController.listAnnouncements);
router.post(
  '/announcements',
  [
    body('title').trim().notEmpty(),
    body('content').trim().notEmpty(),
    body('targetRole').optional().isIn(['all', 'admin', 'faculty', 'student'])
  ],
  validate,
  adminController.createAnnouncement
);
router.delete('/announcements/:id', adminController.deleteAnnouncement);

/* Audit logs */
router.get('/audit-logs', adminController.listAuditLogs);

/* Reports */
router.get('/reports/:type/excel', adminController.exportExcel);
router.get('/reports/:type/pdf', adminController.exportPdf);

module.exports = router;
