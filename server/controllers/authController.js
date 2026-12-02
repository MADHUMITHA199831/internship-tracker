const bcrypt = require('bcrypt');
const userModel = require('../models/userModel');
const studentModel = require('../models/studentModel');
const facultyModel = require('../models/facultyModel');
const { generateAccessToken, generateRefreshToken } = require('../utils/jwt');
const { asyncHandler, success, fail, generateOtp } = require('../utils/helpers');
const { sendOtpEmail, sendRegistrationEmail } = require('../services/emailService');

const OTP_VALID_MINUTES = 10;

function signTokensFor(user) {
  const payload = { id: user.id, role: user.role, email: user.email };
  return {
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload)
  };
}

function sanitizeUser(user) {
  // eslint-disable-next-line no-unused-vars
  const { password, otp, otp_expires_at, reset_token, ...safe } = user;
  return safe;
}

// POST /api/auth/register  — student self-registration only.
// Admin and faculty accounts are created by an admin via /api/admin/users.
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, rollNo, departmentId, yearOfStudy, cgpa } = req.body;

  const existing = await userModel.findByEmail(email);
  if (existing) return fail(res, 409, 'An account with this email already exists.');

  const hashedPassword = await bcrypt.hash(password, 10);
  const userId = await userModel.create({ name, email, password: hashedPassword, role: 'student', phone });

  try {
    await studentModel.create({ userId, rollNo, departmentId, yearOfStudy, cgpa });
  } catch (err) {
    // Roll back the user record if the student profile fails (e.g. duplicate roll no)
    await userModel.remove(userId);
    throw err;
  }

  await sendRegistrationEmail(email, name);

  const user = await userModel.findById(userId);
  const tokens = signTokensFor({ id: userId, role: 'student', email });

  return success(res, 201, 'Registration successful.', { user, ...tokens });
});

// POST /api/auth/login — shared by admin, faculty, and student.
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await userModel.findByEmail(email);
  if (!user) return fail(res, 401, 'Invalid email or password.');
  if (!user.is_active) return fail(res, 403, 'This account has been deactivated. Contact the administrator.');

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) return fail(res, 401, 'Invalid email or password.');

  await userModel.updateLastLogin(user.id);

  let roleProfile = null;
  if (user.role === 'student') roleProfile = await studentModel.findByUserId(user.id);
  if (user.role === 'faculty') roleProfile = await facultyModel.findByUserId(user.id);

  const tokens = signTokensFor(user);
  return success(res, 200, 'Login successful.', {
    user: sanitizeUser(user),
    profile: roleProfile,
    ...tokens
  });
});

// POST /api/auth/forgot-password — issues a 6-digit OTP valid for 10 minutes.
exports.forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await userModel.findByEmail(email);

  // Always return a generic success message so the endpoint can't be used to enumerate emails.
  if (!user) {
    return success(res, 200, 'If that email is registered, an OTP has been sent.');
  }

  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + OTP_VALID_MINUTES * 60 * 1000);
  await userModel.setOtp(user.id, otp, expiresAt);
  await sendOtpEmail(email, user.name, otp);

  return success(res, 200, 'If that email is registered, an OTP has been sent.');
});

// POST /api/auth/verify-otp
exports.verifyOtp = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  const user = await userModel.findByEmail(email);

  if (!user || !user.otp || user.otp !== otp) {
    return fail(res, 400, 'Invalid or expired OTP.');
  }
  if (new Date(user.otp_expires_at) < new Date()) {
    return fail(res, 400, 'OTP has expired. Please request a new one.');
  }

  return success(res, 200, 'OTP verified. You may now reset your password.');
});

// POST /api/auth/reset-password
exports.resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;
  const user = await userModel.findByEmail(email);

  if (!user || !user.otp || user.otp !== otp) {
    return fail(res, 400, 'Invalid or expired OTP.');
  }
  if (new Date(user.otp_expires_at) < new Date()) {
    return fail(res, 400, 'OTP has expired. Please request a new one.');
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);
  await userModel.updatePassword(user.id, hashedPassword);

  return success(res, 200, 'Password reset successful. You can now log in.');
});

// GET /api/auth/me — requires auth middleware
exports.getMe = asyncHandler(async (req, res) => {
  const user = await userModel.findById(req.user.id);
  let roleProfile = null;
  if (user.role === 'student') roleProfile = await studentModel.findByUserId(user.id);
  if (user.role === 'faculty') roleProfile = await facultyModel.findByUserId(user.id);

  return success(res, 200, 'Current user fetched.', { user, profile: roleProfile });
});

// PUT /api/auth/change-password — requires auth middleware
exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await userModel.findByEmail(req.user.email);

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) return fail(res, 401, 'Current password is incorrect.');

  const hashedPassword = await bcrypt.hash(newPassword, 10);
  await userModel.updatePassword(user.id, hashedPassword);

  return success(res, 200, 'Password changed successfully.');
});
