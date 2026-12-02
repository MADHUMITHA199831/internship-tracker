const { pool } = require('../config/db');

exports.create = async ({ userId, title, message, type }) => {
  const [result] = await pool.query(
    'INSERT INTO notifications (user_id, title, message, type) VALUES (:userId, :title, :message, :type)',
    { userId, title, message, type: type || 'info' }
  );
  return result.insertId;
};

exports.createForRole = async ({ role, title, message, type }) => {
  await pool.query(
    `INSERT INTO notifications (user_id, title, message, type)
     SELECT id, :title, :message, :type FROM users WHERE role = :role AND is_active = 1`,
    { role, title, message, type: type || 'info' }
  );
};

exports.createForAll = async ({ title, message, type }) => {
  await pool.query(
    `INSERT INTO notifications (user_id, title, message, type)
     SELECT id, :title, :message, :type FROM users WHERE is_active = 1`,
    { title, message, type: type || 'info' }
  );
};

exports.listByUser = async (userId, { unreadOnly, limit, offset }) => {
  let query = 'SELECT * FROM notifications WHERE user_id = :userId';
  const params = { userId };
  if (unreadOnly) query += ' AND is_read = 0';
  query += ' ORDER BY created_at DESC LIMIT :limit OFFSET :offset';
  params.limit = limit || 20;
  params.offset = offset || 0;
  const [rows] = await pool.query(query, params);
  return rows;
};

exports.markRead = async (id, userId) => {
  await pool.query('UPDATE notifications SET is_read = 1 WHERE id = :id AND user_id = :userId', { id, userId });
};

exports.markAllRead = async (userId) => {
  await pool.query('UPDATE notifications SET is_read = 1 WHERE user_id = :userId', { userId });
};

exports.unreadCount = async (userId) => {
  const [rows] = await pool.query(
    'SELECT COUNT(*) as total FROM notifications WHERE user_id = :userId AND is_read = 0',
    { userId }
  );
  return rows[0].total;
};
