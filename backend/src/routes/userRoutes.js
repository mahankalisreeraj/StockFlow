const express = require('express');
const router = express.Router();

const userController = require('../controllers/userController');
const { authenticateUser, authorizeRole } = require('../middleware/authMiddleware');

// Create user (Admin only)
router.post(
    '/',
    authenticateUser,
    authorizeRole('admin'),
    userController.createUser
);

module.exports = router;