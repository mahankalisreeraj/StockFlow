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

router.get(
    '/',
    authenticateUser,
    authorizeRole('admin'),
    userController.getAllUsers
);

router.get(
    '/:id',
    authenticateUser,
    authorizeRole('admin'),
    userController.getUserById
);

router.put(
    '/:id',
    authenticateUser,
    authorizeRole('admin'),
    userController.updateUser
);

router.patch(
    '/:id/deactivate',
    authenticateUser,
    authorizeRole('admin'),
    userController.deactivateUser
);

module.exports = router;