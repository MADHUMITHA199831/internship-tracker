const { pool } = require('../config/db');

function computeTotal({ punctualityMarks, technicalMarks, communicationMarks, reportMarks }) {
  return (
    Number(punctualityMarks || 0) +
    Number(technicalMarks || 0) +
    Number(communicationMarks || 0) +
    Number(reportMarks || 0)
  );
}

exports.upsert = async ({ internshipId, facultyId, punctualityMarks, technicalMarks, communicationMarks, reportMarks, remarks }) => {
  const totalMarks = computeTotal({ punctualityMarks, technicalMarks, communicationMarks, reportMarks });
  await pool.query(
    `INSERT INTO evaluations (internship_id, faculty_id, punctuality_marks, technical_marks, communication_marks, report_marks, total_marks, remarks)
     VALUES (:internshipId, :facultyId, :punctualityMarks, :technicalMarks, :communicationMarks, :reportMarks, :totalMarks, :remarks)
     ON DUPLICATE KEY UPDATE
       punctuality_marks = VALUES(punctuality_marks),
       technical_marks = VALUES(technical_marks),
       communication_marks = VALUES(communication_marks),
       report_marks = VALUES(report_marks),
       total_marks = VALUES(total_marks),
       remarks = VALUES(remarks)`,
    {
      internshipId, facultyId,
      punctualityMarks: punctualityMarks || 0, technicalMarks: technicalMarks || 0,
      communicationMarks: communicationMarks || 0, reportMarks: reportMarks || 0,
      totalMarks, remarks: remarks || null
    }
  );
};

exports.findByInternship = async (internshipId) => {
  const [rows] = await pool.query('SELECT * FROM evaluations WHERE internship_id = :internshipId', { internshipId });
  return rows[0] || null;
};
