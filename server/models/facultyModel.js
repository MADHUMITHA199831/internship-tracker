const { pool } = require('../config/db');

const BASE_SELECT = `
  SELECT f.id, f.user_id, f.employee_code, f.department_id, f.designation, f.max_students,
         u.name, u.email, u.phone, u.photo, u.is_active,
         d.name AS department_name
  FROM faculty f
  JOIN users u ON f.user_id = u.id
  JOIN departments d ON f.department_id = d.id
`;

exports.findByUserId = async (userId) => {
  const [rows] = await pool.query(`${BASE_SELECT} WHERE f.user_id = :userId`, { userId });
  return rows[0] || null;
};

exports.findById = async (id) => {
  const [rows] = await pool.query(`${BASE_SELECT} WHERE f.id = :id`, { id });
  return rows[0] || null;
};

exports.create = async ({ userId, employeeCode, departmentId, designation, maxStudents }) => {
  const [result] = await pool.query(
    `INSERT INTO faculty (user_id, employee_code, department_id, designation, max_students)
     VALUES (:userId, :employeeCode, :departmentId, :designation, :maxStudents)`,
    { userId, employeeCode, departmentId, designation: designation || 'Assistant Professor', maxStudents: maxStudents || 10 }
  );
  return result.insertId;
};

exports.update = async (id, { employeeCode, designation, maxStudents, departmentId }) => {
  const fields = [];
  const params = { id };
  if (employeeCode !== undefined) { fields.push('employee_code = :employeeCode'); params.employeeCode = employeeCode; }
  if (designation !== undefined) { fields.push('designation = :designation'); params.designation = designation; }
  if (maxStudents !== undefined) { fields.push('max_students = :maxStudents'); params.maxStudents = maxStudents; }
  if (departmentId !== undefined) { fields.push('department_id = :departmentId'); params.departmentId = departmentId; }
  if (fields.length === 0) return;
  await pool.query(`UPDATE faculty SET ${fields.join(', ')} WHERE id = :id`, params);
};

exports.list = async ({ departmentId, search, limit, offset }) => {
  let query = `${BASE_SELECT} WHERE 1=1`;
  const params = {};
  if (departmentId) { query += ' AND f.department_id = :departmentId'; params.departmentId = departmentId; }
  if (search) { query += ' AND (u.name LIKE :search OR f.employee_code LIKE :search)'; params.search = `%${search}%`; }
  query += ' ORDER BY u.name ASC LIMIT :limit OFFSET :offset';
  params.limit = limit;
  params.offset = offset;
  const [rows] = await pool.query(query, params);

  let countQuery = 'SELECT COUNT(*) as total FROM faculty f WHERE 1=1';
  const countParams = {};
  if (departmentId) { countQuery += ' AND f.department_id = :departmentId'; countParams.departmentId = departmentId; }
  const [countRows] = await pool.query(countQuery, countParams);

  return { rows, total: countRows[0].total };
};

exports.remove = async (id) => {
  await pool.query('DELETE FROM faculty WHERE id = :id', { id });
};

exports.countAll = async () => {
  const [rows] = await pool.query('SELECT COUNT(*) as total FROM faculty');
  return rows[0].total;
};

exports.getAssignedStudents = async (facultyId) => {
  const [rows] = await pool.query(
    `SELECT s.id, s.roll_no, s.placement_status, u.id AS user_id, u.name, u.email, d.name AS department_name
     FROM students s
     JOIN users u ON s.user_id = u.id
     JOIN departments d ON s.department_id = d.id
     WHERE s.faculty_guide_id = :facultyId
     ORDER BY u.name ASC`,
    { facultyId }
  );
  return rows;
};
