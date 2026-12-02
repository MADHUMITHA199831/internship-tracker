const auditModel = require('../models/auditModel');

// Fire-and-forget audit logging so a logging failure never breaks the response.
exports.recordAudit = (req, action, entityType, entityId, details) => {
  auditModel
    .log({
      userId: req.user ? req.user.id : null,
      action,
      entityType,
      entityId,
      details,
      ipAddress: req.ip
    })
    .catch((err) => console.error('Audit log failed:', err.message));
};
