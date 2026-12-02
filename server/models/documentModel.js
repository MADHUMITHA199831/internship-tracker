const { pool } = require('../config/db');

exports.record = async ({ studentId, docType, fileName, filePath }) => {
  const [result] = await pool.query(
    `INSERT INTO documents (student_id, doc_type, file_name, file_path)
     VALUES (:studentId, :docType, :fileName, :filePath)`,
    { studentId, docType, fileName, filePath }
  );
  return result.insertId;
};

exports.listByStudent = async (studentId) => {
  const [rows] = await pool.query(
    'SELECT * FROM documents WHERE student_id = :studentId ORDER BY uploaded_at DESC',
    { studentId }
  );
  return rows;
};

exports.list = async ({ docType, search, limit, offset }) => {
  let query = `
    SELECT doc.*, u.name AS student_name, s.roll_no
    FROM documents doc
    JOIN students s ON doc.student_id = s.id
    JOIN users u ON s.user_id = u.id
    WHERE 1=1
  `;
  const params = {};
  if (docType) { query += ' AND doc.doc_type = :docType'; params.docType = docType; }
  if (search) { query += ' AND (u.name LIKE :search OR s.roll_no LIKE :search)'; params.search = `%${search}%`; }
  query += ' ORDER BY doc.uploaded_at DESC LIMIT :limit OFFSET :offset';
  params.limit = limit;
  params.offset = offset;
  const [rows] = await pool.query(query, params);

  let countQuery = 'SELECT COUNT(*) as total FROM documents doc WHERE 1=1';
  const countParams = {};
  if (docType) { countQuery += ' AND doc.doc_type = :docType'; countParams.docType = docType; }
  const [countRows] = await pool.query(countQuery, countParams);

  return { rows, total: countRows[0].total };
};

exports.findById = async (id) => {
  const [rows] = await pool.query('SELECT * FROM documents WHERE id = :id', { id });
  return rows[0] || null;
};

exports.remove = async (id) => {
  await pool.query('DELETE FROM documents WHERE id = :id', { id });
};
