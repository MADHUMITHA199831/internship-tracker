const { pool } = require('../config/db');

exports.create = async ({ title, content, targetRole, createdBy }) => {
  const [result] = await pool.query(
    'INSERT INTO announcements (title, content, target_role, created_by) VALUES (:title, :content, :targetRole, :createdBy)',
    { title, content, targetRole: targetRole || 'all', createdBy }
  );
  return result.insertId;
};

exports.listForRole = async (role, { limit, offset } = {}) => {
  const [rows] = await pool.query(
    `SELECT a.*, u.name AS created_by_name FROM announcements a
     JOIN users u ON a.created_by = u.id
     WHERE a.target_role = 'all' OR a.target_role = :role
     ORDER BY a.created_at DESC LIMIT :limit OFFSET :offset`,
    { role, limit: limit || 20, offset: offset || 0 }
  );
  return rows;
};

exports.listAll = async ({ limit, offset }) => {
  const [rows] = await pool.query(
    `SELECT a.*, u.name AS created_by_name FROM announcements a
     JOIN users u ON a.created_by = u.id
     ORDER BY a.created_at DESC LIMIT :limit OFFSET :offset`,
    { limit: limit || 20, offset: offset || 0 }
  );
  return rows;
};

exports.remove = async (id) => {
  await pool.query('DELETE FROM announcements WHERE id = :id', { id });
};
