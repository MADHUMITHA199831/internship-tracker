const { pool } = require('../config/db');

exports.send = async ({ senderId, receiverId, message }) => {
  const [result] = await pool.query(
    'INSERT INTO messages (sender_id, receiver_id, message) VALUES (:senderId, :receiverId, :message)',
    { senderId, receiverId, message }
  );
  return result.insertId;
};

exports.conversation = async (userAId, userBId, { limit, offset } = {}) => {
  const [rows] = await pool.query(
    `SELECT * FROM messages
     WHERE (sender_id = :userAId AND receiver_id = :userBId) OR (sender_id = :userBId AND receiver_id = :userAId)
     ORDER BY created_at ASC LIMIT :limit OFFSET :offset`,
    { userAId, userBId, limit: limit || 100, offset: offset || 0 }
  );
  return rows;
};

exports.markConversationRead = async (readerId, otherUserId) => {
  await pool.query(
    'UPDATE messages SET is_read = 1 WHERE receiver_id = :readerId AND sender_id = :otherUserId',
    { readerId, otherUserId }
  );
};

exports.unreadCount = async (userId) => {
  const [rows] = await pool.query(
    'SELECT COUNT(*) as total FROM messages WHERE receiver_id = :userId AND is_read = 0',
    { userId }
  );
  return rows[0].total;
};
