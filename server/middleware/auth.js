const { verifyAccessToken } = require('../utils/jwt');
const { fail } = require('../utils/helpers');
const { pool } = require('../config/db');

exports.protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return fail(res, 401, 'Not authorized. No token provided.');
    }
    const token = authHeader.split(' ')[1];

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return fail(res, 401, 'Session expired. Please log in again.');
      }
      return fail(res, 401, 'Invalid token.');
    }

    const [rows] = await pool.query(
      'SELECT id, name, email, role, is_active FROM users WHERE id = :id LIMIT 1',
      { id: decoded.id }
    );

    if (rows.length === 0) return fail(res, 401, 'User no longer exists.');
    if (!rows[0].is_active) return fail(res, 403, 'Account has been deactivated.');

    req.user = rows[0];
    next();
  } catch (err) {
    next(err);
  }
};

exports.authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return fail(res, 403, 'You do not have permission to perform this action.');
  }
  next();
};
