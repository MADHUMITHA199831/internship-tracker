const { pool } = require('../config/db');

exports.create = async ({ internshipId, title, summary, filePath }) => {
  const [result] = await pool.query(
    `INSERT INTO final_reports (internship_id, title, summary, file_path)
     VALUES (:internshipId, :title, :summary, :filePath)`,
    { internshipId, title, summary, filePath: filePath || null }
  );
  return result.insertId;
};

exports.findByInternship = async (internshipId) => {
  const [rows] = await pool.query('SELECT * FROM final_reports WHERE internship_id = :internshipId', { internshipId });
  return rows[0] || null;
};

exports.findById = async (id) => {
  const [rows] = await pool.query('SELECT * FROM final_reports WHERE id = :id', { id });
  return rows[0] || null;
};

exports.review = async (id, { status, facultyRemarks, marks, reviewerId }) => {
  await pool.query(
    `UPDATE final_reports SET status = :status, faculty_remarks = :facultyRemarks, marks = :marks, reviewed_by = :reviewerId, reviewed_at = NOW()
     WHERE id = :id`,
    { id, status, facultyRemarks: facultyRemarks || null, marks: marks !== undefined ? marks : null, reviewerId }
  );
};

exports.listPendingByFaculty = async (facultyId) => {
  const [rows] = await pool.query(
    `SELECT fr.*, u.name AS student_name, i.role_title
     FROM final_reports fr
     JOIN internships i ON fr.internship_id = i.id
     JOIN students s ON i.student_id = s.id
     JOIN users u ON s.user_id = u.id
     WHERE s.faculty_guide_id = :facultyId AND fr.status = 'submitted'
     ORDER BY fr.created_at ASC`,
    { facultyId }
  );
  return rows;
};
