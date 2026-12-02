const notificationModel = require('../models/notificationModel');
const { asyncHandler, success, getPagination } = require('../utils/helpers');

// GET /api/notifications
exports.listMine = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req, 10, 50);
  const rows = await notificationModel.listByUser(req.user.id, {
    unreadOnly: req.query.unreadOnly === 'true',
    limit,
    offset
  });
  const unreadCount = await notificationModel.unreadCount(req.user.id);
  return success(res, 200, 'Notifications fetched.', rows, { page, limit, unreadCount });
});

// PATCH /api/notifications/:id/read
exports.markRead = asyncHandler(async (req, res) => {
  await notificationModel.markRead(req.params.id, req.user.id);
  return success(res, 200, 'Notification marked as read.');
});

// PATCH /api/notifications/read-all
exports.markAllRead = asyncHandler(async (req, res) => {
  await notificationModel.markAllRead(req.user.id);
  return success(res, 200, 'All notifications marked as read.');
});
