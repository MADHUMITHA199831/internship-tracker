const { pool } = require('../config/db');

exports.create = async ({ internshipId, logDate, workDescription, hoursSpent }) => {
  const [result] = await pool.query(
    `INSERT INTO daily_logs (internship_id, log_date, work_description, hours_spent)
     VALUES (:internshipId, :logDate, :workDescription, :hoursSpent)`,
    { internshipId, logDate, workDescription, hoursSpent: hoursSpent || 8.0 }
  );
  return result.insertId;
};

exports.listByInternship = async (internshipId) => {
  const [rows] = await pool.query(
    'SELECT * FROM daily_logs WHERE internship_id = :internshipId ORDER BY log_date DESC',
    { internshipId }
  );
  return rows;
};

exports.update = async (id, internshipId, { workDescription, hoursSpent }) => {
  const fields = [];
  const params = { id, internshipId };
  if (workDescription !== undefined) { fields.push('work_description = :workDescription'); params.workDescription = workDescription; }
  if (hoursSpent !== undefined) { fields.push('hours_spent = :hoursSpent'); params.hoursSpent = hoursSpent; }
  if (fields.length === 0) return;
  // internship_id check scopes the update to the owning student's own record
  await pool.query(`UPDATE daily_logs SET ${fields.join(', ')} WHERE id = :id AND internship_id = :internshipId`, params);
};

exports.remove = async (id, internshipId) => {
  await pool.query('DELETE FROM daily_logs WHERE id = :id AND internship_id = :internshipId', { id, internshipId });
};
