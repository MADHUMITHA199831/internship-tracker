const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const authController = require('../controllers/authController');

const router = express.Router();

const passwordRule = body('password')
  .isLength({ min: 8 })
  .withMessage('Password must be at least 8 characters long.')
  .matches(/\d/)
  .withMessage('Password must contain at least one number.');

router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required.'),
    body('email').isEmail().withMessage('A valid email is required.').normalizeEmail(),
    passwordRule,
    body('phone').optional().isMobilePhone().withMessage('A valid phone number is required.'),
    body('rollNo').trim().notEmpty().withMessage('Roll number is required.'),
    body('departmentId').isInt({ min: 1 }).withMessage('A valid department is required.'),
    body('yearOfStudy').optional().isInt({ min: 1, max: 6 }),
    body('cgpa').optional().isFloat({ min: 0, max: 10 })
  ],
  validate,
  authController.register
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('A valid email is required.').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required.')
  ],
  validate,
  authController.login
);

router.post(
  '/forgot-password',
  [body('email').isEmail().withMessage('A valid email is required.').normalizeEmail()],
  validate,
  authController.forgotPassword
);

router.post(
  '/verify-otp',
  [
    body('email').isEmail().normalizeEmail(),
    body('otp').isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits.')
  ],
  validate,
  authController.verifyOtp
);

router.post(
  '/reset-password',
  [
    body('email').isEmail().normalizeEmail(),
    body('otp').isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits.'),
    body('newPassword')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long.')
      .matches(/\d/)
      .withMessage('Password must contain at least one number.')
  ],
  validate,
  authController.resetPassword
);

router.get('/me', protect, authController.getMe);

router.put(
  '/change-password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long.')
      .matches(/\d/)
      .withMessage('Password must contain at least one number.')
  ],
  validate,
  authController.changePassword
);

module.exports = router;
