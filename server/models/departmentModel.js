const { pool } = require('../config/db');

exports.list = async () => {
  const [rows] = await pool.query('SELECT * FROM departments ORDER BY name ASC');
  return rows;
};

exports.findById = async (id) => {
  const [rows] = await pool.query('SELECT * FROM departments WHERE id = :id', { id });
  return rows[0] || null;
};

exports.create = async ({ name, code }) => {
  const [result] = await pool.query('INSERT INTO departments (name, code) VALUES (:name, :code)', { name, code });
  return result.insertId;
};

exports.update = async (id, { name, code }) => {
  await pool.query('UPDATE departments SET name = :name, code = :code WHERE id = :id', { name, code, id });
};

exports.remove = async (id) => {
  await pool.query('DELETE FROM departments WHERE id = :id', { id });
};
