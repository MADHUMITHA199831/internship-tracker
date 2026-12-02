const { pool } = require('../config/db');

exports.list = async ({ status, search, limit, offset }) => {
  let query = 'SELECT * FROM companies WHERE 1=1';
  const params = {};
  if (status) { query += ' AND status = :status'; params.status = status; }
  if (search) { query += ' AND (name LIKE :search OR location LIKE :search OR industry LIKE :search)'; params.search = `%${search}%`; }
  query += ' ORDER BY name ASC LIMIT :limit OFFSET :offset';
  params.limit = limit;
  params.offset = offset;
  const [rows] = await pool.query(query, params);

  let countQuery = 'SELECT COUNT(*) as total FROM companies WHERE 1=1';
  const countParams = {};
  if (status) { countQuery += ' AND status = :status'; countParams.status = status; }
  if (search) { countQuery += ' AND (name LIKE :search OR location LIKE :search OR industry LIKE :search)'; countParams.search = `%${search}%`; }
  const [countRows] = await pool.query(countQuery, countParams);

  return { rows, total: countRows[0].total };
};

exports.findById = async (id) => {
  const [rows] = await pool.query('SELECT * FROM companies WHERE id = :id', { id });
  return rows[0] || null;
};

exports.create = async ({ name, hrName, hrEmail, hrPhone, location, website, industry, status }) => {
  const [result] = await pool.query(
    `INSERT INTO companies (name, hr_name, hr_email, hr_phone, location, website, industry, status)
     VALUES (:name, :hrName, :hrEmail, :hrPhone, :location, :website, :industry, :status)`,
    { name, hrName: hrName || null, hrEmail: hrEmail || null, hrPhone: hrPhone || null, location: location || null, website: website || null, industry: industry || null, status: status || 'active' }
  );
  return result.insertId;
};

exports.update = async (id, { name, hrName, hrEmail, hrPhone, location, website, industry, status }) => {
  const params = { id };
  const explicit = [];
  if (name !== undefined) { explicit.push('name = :name'); params.name = name; }
  if (hrName !== undefined) { explicit.push('hr_name = :hrName'); params.hrName = hrName; }
  if (hrEmail !== undefined) { explicit.push('hr_email = :hrEmail'); params.hrEmail = hrEmail; }
  if (hrPhone !== undefined) { explicit.push('hr_phone = :hrPhone'); params.hrPhone = hrPhone; }
  if (location !== undefined) { explicit.push('location = :location'); params.location = location; }
  if (website !== undefined) { explicit.push('website = :website'); params.website = website; }
  if (industry !== undefined) { explicit.push('industry = :industry'); params.industry = industry; }
  if (status !== undefined) { explicit.push('status = :status'); params.status = status; }
  if (explicit.length === 0) return;
  await pool.query(`UPDATE companies SET ${explicit.join(', ')} WHERE id = :id`, params);
};

exports.remove = async (id) => {
  await pool.query('DELETE FROM companies WHERE id = :id', { id });
};

exports.countAll = async () => {
  const [rows] = await pool.query('SELECT COUNT(*) as total FROM companies');
  return rows[0].total;
};
