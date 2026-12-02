const { pool } = require('../config/db');

const BASE_SELECT = `
  SELECT dr.*, c.name AS company_name, c.location AS company_location, dep.name AS department_name
  FROM internship_drives dr
  JOIN companies c ON dr.company_id = c.id
  LEFT JOIN departments dep ON dr.eligible_department_id = dep.id
`;

exports.list = async ({ status, departmentId, search, limit, offset }) => {
  let query = `${BASE_SELECT} WHERE 1=1`;
  const params = {};
  if (status) { query += ' AND dr.status = :status'; params.status = status; }
  if (departmentId) { query += ' AND (dr.eligible_department_id = :departmentId OR dr.eligible_department_id IS NULL)'; params.departmentId = departmentId; }
  if (search) { query += ' AND (dr.title LIKE :search OR c.name LIKE :search)'; params.search = `%${search}%`; }
  query += ' ORDER BY dr.created_at DESC LIMIT :limit OFFSET :offset';
  params.limit = limit;
  params.offset = offset;
  const [rows] = await pool.query(query, params);

  let countQuery = 'SELECT COUNT(*) as total FROM internship_drives dr WHERE 1=1';
  const countParams = {};
  if (status) { countQuery += ' AND dr.status = :status'; countParams.status = status; }
  if (search) { countQuery += ' AND dr.title LIKE :search'; countParams.search = `%${search}%`; }
  const [countRows] = await pool.query(countQuery, countParams);

  return { rows, total: countRows[0].total };
};

exports.findById = async (id) => {
  const [rows] = await pool.query(`${BASE_SELECT} WHERE dr.id = :id`, { id });
  return rows[0] || null;
};

exports.create = async ({ companyId, title, description, requiredSkills, packageAmount, durationWeeks, mode, openings, eligibleDepartmentId, minCgpa, applicationDeadline, startDate, createdBy }) => {
  const [result] = await pool.query(
    `INSERT INTO internship_drives
     (company_id, title, description, required_skills, package_amount, duration_weeks, mode, openings, eligible_department_id, min_cgpa, application_deadline, start_date, created_by)
     VALUES (:companyId, :title, :description, :requiredSkills, :packageAmount, :durationWeeks, :mode, :openings, :eligibleDepartmentId, :minCgpa, :applicationDeadline, :startDate, :createdBy)`,
    {
      companyId, title, description: description || null, requiredSkills: requiredSkills || null,
      packageAmount: packageAmount || null, durationWeeks: durationWeeks || 8, mode: mode || 'offline',
      openings: openings || 1, eligibleDepartmentId: eligibleDepartmentId || null, minCgpa: minCgpa || 0,
      applicationDeadline: applicationDeadline || null, startDate: startDate || null, createdBy
    }
  );
  return result.insertId;
};

exports.update = async (id, fields) => {
  const colMap = {
    title: 'title', description: 'description', requiredSkills: 'required_skills',
    packageAmount: 'package_amount', durationWeeks: 'duration_weeks', mode: 'mode',
    openings: 'openings', eligibleDepartmentId: 'eligible_department_id', minCgpa: 'min_cgpa',
    applicationDeadline: 'application_deadline', startDate: 'start_date', status: 'status'
  };
  const setClauses = [];
  const params = { id };
  Object.entries(colMap).forEach(([key, col]) => {
    if (fields[key] !== undefined) {
      setClauses.push(`${col} = :${key}`);
      params[key] = fields[key];
    }
  });
  if (setClauses.length === 0) return;
  await pool.query(`UPDATE internship_drives SET ${setClauses.join(', ')} WHERE id = :id`, params);
};

exports.remove = async (id) => {
  await pool.query('DELETE FROM internship_drives WHERE id = :id', { id });
};

exports.countOpen = async () => {
  const [rows] = await pool.query("SELECT COUNT(*) as total FROM internship_drives WHERE status = 'open'");
  return rows[0].total;
};
