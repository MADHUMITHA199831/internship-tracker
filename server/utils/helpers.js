// Wraps an async route handler so rejected promises are forwarded to Express error handler
exports.asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Generates a 6-digit numeric OTP
exports.generateOtp = () => String(Math.floor(100000 + Math.random() * 900000));

// Standard success response shape
exports.success = (res, statusCode, message, data = null, meta = null) => {
  const payload = { success: true, message };
  if (data !== null) payload.data = data;
  if (meta !== null) payload.meta = meta;
  return res.status(statusCode).json(payload);
};

// Standard error response shape
exports.fail = (res, statusCode, message, errors = null) => {
  const payload = { success: false, message };
  if (errors) payload.errors = errors;
  return res.status(statusCode).json(payload);
};

// Simple pagination helper — reads page/limit query params safely
exports.getPagination = (req, defaultLimit = 10, maxLimit = 100) => {
  let page = parseInt(req.query.page, 10);
  let limit = parseInt(req.query.limit, 10);
  if (!Number.isInteger(page) || page < 1) page = 1;
  if (!Number.isInteger(limit) || limit < 1) limit = defaultLimit;
  if (limit > maxLimit) limit = maxLimit;
  const offset = (page - 1) * limit;
  return { page, limit, offset };
};

// Basic AI-style skill matching: scores a student's skills against a drive's required skills.
// This is a transparent, explainable heuristic (Jaccard-style overlap), not a black-box ML model.
exports.computeSkillMatchScore = (studentSkillsCsv = '', requiredSkillsCsv = '') => {
  const norm = (csv) =>
    csv
      .toLowerCase()
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const studentSkills = new Set(norm(studentSkillsCsv));
  const requiredSkills = new Set(norm(requiredSkillsCsv));
  if (requiredSkills.size === 0) return 0;

  let matchCount = 0;
  requiredSkills.forEach((skill) => {
    if (studentSkills.has(skill)) matchCount += 1;
  });

  return Math.round((matchCount / requiredSkills.size) * 100);
};

// Basic resume "score": rewards presence of key sections/keywords. Transparent heuristic, not ML.
exports.computeResumeScore = (resumeText = '') => {
  const text = resumeText.toLowerCase();
  const sections = ['education', 'experience', 'projects', 'skills', 'certifications', 'contact'];
  let score = 0;
  sections.forEach((s) => {
    if (text.includes(s)) score += 100 / sections.length;
  });
  return Math.round(score);
};
