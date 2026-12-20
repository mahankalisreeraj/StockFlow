
const express = require('express');
const router = express.Router();

const userChangeRequestController = require('../controllers/userChangeRequestController');

const {
    authenticateUser,
    authorizeRole
} = require('../middleware/authMiddleware');


// Create change request (User)
router.post(
    '/',
    authenticateUser,
    userChangeRequestController.createChangeRequest
);


// Get my change requests (User)
router.get(
    '/my-requests',
    authenticateUser,
    userChangeRequestController.getMyChangeRequests
);


// Get all change requests (Admin only)
router.get(
    '/',
    authenticateUser,
    authorizeRole('admin'),
    userChangeRequestController.getAllChangeRequests
);


// Review change request (Admin only)
router.patch(
    '/:id/review',
    authenticateUser,
    authorizeRole('admin'),
    userChangeRequestController.reviewChangeRequest
);


module.exports = router;
