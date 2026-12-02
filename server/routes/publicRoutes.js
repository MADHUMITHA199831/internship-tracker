const express = require('express');
const departmentModel = require('../models/departmentModel');
const { asyncHandler, success } = require('../utils/helpers');

const router = express.Router();

// GET /api/public/departments — needed by the student registration form,
// which runs before the user is authenticated.
router.get(
  '/departments',
  asyncHandler(async (req, res) => {
    const rows = await departmentModel.list();
    return success(res, 200, 'Departments fetched.', rows);
  })
);

module.exports = router;
