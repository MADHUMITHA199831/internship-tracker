const { pool } = require('../config/db');

exports.log = async ({ userId, action, entityType, entityId, details, ipAddress }) => {
  await pool.query(
    `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
     VALUES (:userId, :action, :entityType, :entityId, :details, :ipAddress)`,
    {
      userId: userId || null,
      action,
      entityType: entityType || null,
      entityId: entityId || null,
      details: details ? JSON.stringify(details) : null,
      ipAddress: ipAddress || null
    }
  );
};

exports.list = async ({ userId, action, limit, offset }) => {
  let query = `
    SELECT al.*, u.name AS user_name
    FROM audit_logs al
    LEFT JOIN users u ON al.user_id = u.id
    WHERE 1=1
  `;
  const params = {};
  if (userId) { query += ' AND al.user_id = :userId'; params.userId = userId; }
  if (action) { query += ' AND al.action LIKE :action'; params.action = `%${action}%`; }
  query += ' ORDER BY al.created_at DESC LIMIT :limit OFFSET :offset';
  params.limit = limit || 50;
  params.offset = offset || 0;
  const [rows] = await pool.query(query, params);
  return rows;
};
