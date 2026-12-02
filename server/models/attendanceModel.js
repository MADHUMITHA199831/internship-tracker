const { pool } = require('../config/db');

exports.mark = async ({ internshipId, attendanceDate, status, markedBy }) => {
  await pool.query(
    `INSERT INTO attendance (internship_id, attendance_date, status, marked_by)
     VALUES (:internshipId, :attendanceDate, :status, :markedBy)
     ON DUPLICATE KEY UPDATE status = :status, marked_by = :markedBy`,
    { internshipId, attendanceDate, status, markedBy: markedBy || null }
  );
};

exports.listByInternship = async (internshipId, { from, to } = {}) => {
  let query = 'SELECT * FROM attendance WHERE internship_id = :internshipId';
  const params = { internshipId };
  if (from) { query += ' AND attendance_date >= :from'; params.from = from; }
  if (to) { query += ' AND attendance_date <= :to'; params.to = to; }
  query += ' ORDER BY attendance_date DESC';
  const [rows] = await pool.query(query, params);
  return rows;
};

exports.summary = async (internshipId) => {
  const [rows] = await pool.query(
    `SELECT status, COUNT(*) as count FROM attendance WHERE internship_id = :internshipId GROUP BY status`,
    { internshipId }
  );
  return rows;
};
