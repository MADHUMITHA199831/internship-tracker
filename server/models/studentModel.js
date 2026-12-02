const { pool } = require('../config/db');

const BASE_SELECT = `
  SELECT s.id, s.user_id, s.roll_no, s.department_id, s.year_of_study, s.cgpa, s.skills,
         s.resume, s.faculty_guide_id, s.placement_status, s.created_at,
         u.name, u.email, u.phone, u.photo, u.is_active,
         d.name AS department_name,
         fu.name AS faculty_guide_name
  FROM students s
  JOIN users u ON s.user_id = u.id
  JOIN departments d ON s.department_id = d.id
  LEFT JOIN faculty f ON s.faculty_guide_id = f.id
  LEFT JOIN users fu ON f.user_id = fu.id
`;

exports.findByUserId = async (userId) => {
  const [rows] = await pool.query(`${BASE_SELECT} WHERE s.user_id = :userId`, { userId });
  return rows[0] || null;
};

exports.findById = async (id) => {
  const [rows] = await pool.query(`${BASE_SELECT} WHERE s.id = :id`, { id });
  return rows[0] || null;
};

exports.create = async ({ userId, rollNo, departmentId, yearOfStudy, cgpa }) => {
  const [result] = await pool.query(
    `INSERT INTO students (user_id, roll_no, department_id, year_of_study, cgpa)
     VALUES (:userId, :rollNo, :departmentId, :yearOfStudy, :cgpa)`,
    { userId, rollNo, departmentId, yearOfStudy: yearOfStudy || 3, cgpa: cgpa || null }
  );
  return result.insertId;
};

exports.updateProfile = async (id, { skills, cgpa, yearOfStudy, resume }) => {
  const fields = [];
  const params = { id };
  if (skills !== undefined) { fields.push('skills = :skills'); params.skills = skills; }
  if (cgpa !== undefined) { fields.push('cgpa = :cgpa'); params.cgpa = cgpa; }
  if (yearOfStudy !== undefined) { fields.push('year_of_study = :yearOfStudy'); params.yearOfStudy = yearOfStudy; }
  if (resume !== undefined) { fields.push('resume = :resume'); params.resume = resume; }
  if (fields.length === 0) return;
  await pool.query(`UPDATE students SET ${fields.join(', ')} WHERE id = :id`, params);
};

exports.assignFacultyGuide = async (studentId, facultyId) => {
  await pool.query('UPDATE students SET faculty_guide_id = :facultyId WHERE id = :studentId', { facultyId, studentId });
};

exports.updatePlacementStatus = async (studentId, status) => {
  await pool.query('UPDATE students SET placement_status = :status WHERE id = :studentId', { status, studentId });
};

exports.list = async ({ departmentId, facultyGuideId, status, search, limit, offset }) => {
  let query = `${BASE_SELECT} WHERE 1=1`;
  const params = {};
  if (departmentId) { query += ' AND s.department_id = :departmentId'; params.departmentId = departmentId; }
  if (facultyGuideId) { query += ' AND s.faculty_guide_id = :facultyGuideId'; params.facultyGuideId = facultyGuideId; }
  if (status) { query += ' AND s.placement_status = :status'; params.status = status; }
  if (search) { query += ' AND (u.name LIKE :search OR s.roll_no LIKE :search)'; params.search = `%${search}%`; }
  query += ' ORDER BY s.created_at DESC LIMIT :limit OFFSET :offset';
  params.limit = limit;
  params.offset = offset;
  const [rows] = await pool.query(query, params);

  let countQuery = 'SELECT COUNT(*) as total FROM students s WHERE 1=1';
  const countParams = {};
  if (departmentId) { countQuery += ' AND s.department_id = :departmentId'; countParams.departmentId = departmentId; }
  if (facultyGuideId) { countQuery += ' AND s.faculty_guide_id = :facultyGuideId'; countParams.facultyGuideId = facultyGuideId; }
  if (status) { countQuery += ' AND s.placement_status = :status'; countParams.status = status; }
  if (search) { countQuery += ' AND s.roll_no LIKE :search'; countParams.search = `%${search}%`; }
  const [countRows] = await pool.query(countQuery, countParams);

  return { rows, total: countRows[0].total };
};

exports.remove = async (id) => {
  await pool.query('DELETE FROM students WHERE id = :id', { id });
};

exports.countAll = async () => {
  const [rows] = await pool.query('SELECT COUNT(*) as total FROM students');
  return rows[0].total;
};

exports.countByDepartment = async () => {
  const [rows] = await pool.query(`
    SELECT d.name AS department, COUNT(s.id) AS count
    FROM departments d LEFT JOIN students s ON s.department_id = d.id
    GROUP BY d.id, d.name ORDER BY d.name
  `);
  return rows;
};
