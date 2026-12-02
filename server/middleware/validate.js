const { validationResult } = require('express-validator');

// Runs after an array of express-validator checks; forwards a structured error to errorHandler
module.exports = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const err = new Error('Validation failed');
    err.statusCode = 422;
    err.validationErrors = errors.array().map((e) => ({ field: e.path, message: e.msg }));
    return next(err);
  }
  next();
};
