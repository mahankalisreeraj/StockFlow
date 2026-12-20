const express = require('express');
const router = express.Router();

const businessSettingsController = require('../controllers/businessSettingsController');
const { authenticateUser, authorizeRole } = require('../middleware/authMiddleware');

// Get business settings (Admin only)
router.get(
    '/',
    authenticateUser,
    authorizeRole('admin'),
    businessSettingsController.getBusinessSettings
);

router.put(
    '/',
    authenticateUser,
    authorizeRole('admin'),
    businessSettingsController.updateBusinessSettings 
);

module.exports = router;