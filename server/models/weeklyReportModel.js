const { pool } = require('../config/db');

exports.create = async ({ internshipId, weekNumber, summary, filePath }) => {
  const [result] = await pool.query(
    `INSERT INTO weekly_reports (internship_id, week_number, summary, file_path)
     VALUES (:internshipId, :weekNumber, :summary, :filePath)`,
    { internshipId, weekNumber, summary, filePath: filePath || null }
  );
  return result.insertId;
};

exports.listByInternship = async (internshipId) => {
  const [rows] = await pool.query(
    'SELECT * FROM weekly_reports WHERE internship_id = :internshipId ORDER BY week_number ASC',
    { internshipId }
  );
  return rows;
};

exports.findById = async (id) => {
  const [rows] = await pool.query('SELECT * FROM weekly_reports WHERE id = :id', { id });
  return rows[0] || null;
};

exports.review = async (id, { status, facultyRemarks, reviewerId }) => {
  await pool.query(
    `UPDATE weekly_reports SET status = :status, faculty_remarks = :facultyRemarks, reviewed_by = :reviewerId, reviewed_at = NOW()
     WHERE id = :id`,
    { id, status, facultyRemarks: facultyRemarks || null, reviewerId }
  );
};

exports.listPendingByFaculty = async (facultyId) => {
  const [rows] = await pool.query(
    `SELECT wr.*, u.name AS student_name, i.role_title
     FROM weekly_reports wr
     JOIN internships i ON wr.internship_id = i.id
     JOIN students s ON i.student_id = s.id
     JOIN users u ON s.user_id = u.id
     WHERE s.faculty_guide_id = :facultyId AND wr.status = 'submitted'
     ORDER BY wr.created_at ASC`,
    { facultyId }
  );
  return rows;
};
