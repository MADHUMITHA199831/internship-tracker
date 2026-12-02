const { pool } = require('../config/db');

const BASE_SELECT = `
  SELECT i.*, s.roll_no, u.name AS student_name, u.email AS student_email,
         c.name AS company_name, d.name AS department_name
  FROM internships i
  JOIN students s ON i.student_id = s.id
  JOIN users u ON s.user_id = u.id
  JOIN departments d ON s.department_id = d.id
  JOIN companies c ON i.company_id = c.id
`;

exports.findById = async (id) => {
  const [rows] = await pool.query(`${BASE_SELECT} WHERE i.id = :id`, { id });
  return rows[0] || null;
};

exports.findByStudentId = async (studentId) => {
  const [rows] = await pool.query(`${BASE_SELECT} WHERE i.student_id = :studentId ORDER BY i.created_at DESC`, { studentId });
  return rows;
};

exports.create = async ({ studentId, driveId, companyId, roleTitle, packageAmount, mode }) => {
  const [result] = await pool.query(
    `INSERT INTO internships (student_id, drive_id, company_id, role_title, package_amount, mode)
     VALUES (:studentId, :driveId, :companyId, :roleTitle, :packageAmount, :mode)`,
    { studentId, driveId: driveId || null, companyId, roleTitle, packageAmount: packageAmount || null, mode: mode || 'offline' }
  );
  return result.insertId;
};

exports.approve = async (id, approverId) => {
  await pool.query(
    "UPDATE internships SET status = 'approved', approved_by = :approverId, approved_at = NOW(), rejection_reason = NULL WHERE id = :id",
    { id, approverId }
  );
};

exports.reject = async (id, approverId, reason) => {
  await pool.query(
    "UPDATE internships SET status = 'rejected', approved_by = :approverId, approved_at = NOW(), rejection_reason = :reason WHERE id = :id",
    { id, approverId, reason: reason || null }
  );
};

exports.updateStatus = async (id, status) => {
  await pool.query('UPDATE internships SET status = :status WHERE id = :id', { id, status });
};

exports.setDocument = async (id, column, filePath) => {
  const allowed = ['offer_letter', 'completion_certificate'];
  if (!allowed.includes(column)) throw new Error('Invalid document column.');
  await pool.query(`UPDATE internships SET ${column} = :filePath WHERE id = :id`, { id, filePath });
};

exports.setDates = async (id, { startDate, endDate }) => {
  await pool.query('UPDATE internships SET start_date = :startDate, end_date = :endDate WHERE id = :id', { id, startDate, endDate });
};

exports.list = async ({ status, companyId, facultyGuideId, departmentId, search, limit, offset }) => {
  let query = `${BASE_SELECT} WHERE 1=1`;
  const params = {};
  if (status) { query += ' AND i.status = :status'; params.status = status; }
  if (companyId) { query += ' AND i.company_id = :companyId'; params.companyId = companyId; }
  if (departmentId) { query += ' AND s.department_id = :departmentId'; params.departmentId = departmentId; }
  if (facultyGuideId) { query += ' AND s.faculty_guide_id = :facultyGuideId'; params.facultyGuideId = facultyGuideId; }
  if (search) { query += ' AND (u.name LIKE :search OR c.name LIKE :search OR i.role_title LIKE :search)'; params.search = `%${search}%`; }
  query += ' ORDER BY i.created_at DESC LIMIT :limit OFFSET :offset';
  params.limit = limit;
  params.offset = offset;
  const [rows] = await pool.query(query, params);

  let countQuery = 'SELECT COUNT(*) as total FROM internships i JOIN students s ON i.student_id = s.id WHERE 1=1';
  const countParams = {};
  if (status) { countQuery += ' AND i.status = :status'; countParams.status = status; }
  if (companyId) { countQuery += ' AND i.company_id = :companyId'; countParams.companyId = companyId; }
  if (departmentId) { countQuery += ' AND s.department_id = :departmentId'; countParams.departmentId = departmentId; }
  if (facultyGuideId) { countQuery += ' AND s.faculty_guide_id = :facultyGuideId'; countParams.facultyGuideId = facultyGuideId; }
  const [countRows] = await pool.query(countQuery, countParams);

  return { rows, total: countRows[0].total };
};

exports.countByStatus = async () => {
  const [rows] = await pool.query('SELECT status, COUNT(*) as count FROM internships GROUP BY status');
  return rows;
};

exports.countByMonth = async () => {
  const [rows] = await pool.query(`
    SELECT DATE_FORMAT(created_at, '%Y-%m') AS month, COUNT(*) AS count
    FROM internships GROUP BY month ORDER BY month ASC LIMIT 12
  `);
  return rows;
};
