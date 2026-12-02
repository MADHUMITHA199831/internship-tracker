const { pool } = require('../config/db');

exports.findByEmail = async (email) => {
  const [rows] = await pool.query('SELECT * FROM users WHERE email = :email LIMIT 1', { email });
  return rows[0] || null;
};

exports.findById = async (id) => {
  const [rows] = await pool.query(
    'SELECT id, name, email, role, phone, photo, is_active, last_login, created_at FROM users WHERE id = :id LIMIT 1',
    { id }
  );
  return rows[0] || null;
};

exports.create = async ({ name, email, password, role, phone }) => {
  const [result] = await pool.query(
    'INSERT INTO users (name, email, password, role, phone) VALUES (:name, :email, :password, :role, :phone)',
    { name, email, password, role, phone: phone || null }
  );
  return result.insertId;
};

exports.updatePassword = async (id, hashedPassword) => {
  await pool.query('UPDATE users SET password = :password, otp = NULL, otp_expires_at = NULL WHERE id = :id', {
    password: hashedPassword,
    id
  });
};

exports.setOtp = async (id, otp, expiresAt) => {
  await pool.query('UPDATE users SET otp = :otp, otp_expires_at = :expiresAt WHERE id = :id', {
    otp,
    expiresAt,
    id
  });
};

exports.updateLastLogin = async (id) => {
  await pool.query('UPDATE users SET last_login = NOW() WHERE id = :id', { id });
};

exports.updateProfile = async (id, { name, email, phone, photo }) => {
  const fields = [];
  const params = { id };
  if (name !== undefined) {
    fields.push('name = :name');
    params.name = name;
  }
  if (email !== undefined) {
    fields.push('email = :email');
    params.email = email;
  }
  if (phone !== undefined) {
    fields.push('phone = :phone');
    params.phone = phone;
  }
  if (photo !== undefined) {
    fields.push('photo = :photo');
    params.photo = photo;
  }
  if (fields.length === 0) return;
  await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE id = :id`, params);
};

exports.setActive = async (id, isActive) => {
  await pool.query('UPDATE users SET is_active = :isActive WHERE id = :id', { isActive, id });
};

exports.remove = async (id) => {
  await pool.query('DELETE FROM users WHERE id = :id', { id });
};

exports.list = async ({ role, search, limit, offset }) => {
  let query = 'SELECT id, name, email, role, phone, is_active, created_at FROM users WHERE 1=1';
  const params = {};
  if (role) {
    query += ' AND role = :role';
    params.role = role;
  }
  if (search) {
    query += ' AND (name LIKE :search OR email LIKE :search)';
    params.search = `%${search}%`;
  }
  query += ' ORDER BY created_at DESC LIMIT :limit OFFSET :offset';
  params.limit = limit;
  params.offset = offset;
  const [rows] = await pool.query(query, params);

  let countQuery = 'SELECT COUNT(*) as total FROM users WHERE 1=1';
  const countParams = {};
  if (role) {
    countQuery += ' AND role = :role';
    countParams.role = role;
  }
  if (search) {
    countQuery += ' AND (name LIKE :search OR email LIKE :search)';
    countParams.search = `%${search}%`;
  }
  const [countRows] = await pool.query(countQuery, countParams);

  return { rows, total: countRows[0].total };
};
