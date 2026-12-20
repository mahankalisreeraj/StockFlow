
const express = require('express');
const router = express.Router();

const dashboardController = require('../controllers/dashboardController');
const { authenticateUser } = require('../middleware/authMiddleware');

// Get dashboard summary
router.get(
    '/summary',
    authenticateUser,
    dashboardController.getDashboardSummary
);

router.get(
    '/sales-purchases',
    authenticateUser,
    dashboardController.getSalesPurchases
);


router.get(
    '/inventory-status',
    authenticateUser,
    dashboardController.getInventoryStatus
);

// Get recent sales and purchase activity
router.get(
    '/recent-activity',
    authenticateUser,
    dashboardController.getRecentActivity
);

module.exports = router;
