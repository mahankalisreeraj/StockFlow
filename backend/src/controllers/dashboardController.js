const dashboardModel = require('../models/dashboardModel');

// Get dashboard summary
const getDashboardSummary = async (req, res) => {

    try {

        const result = await dashboardModel.getDashboardSummary();

        return res.status(200).json({
            success: true,
            message: 'Dashboard summary retrieved successfully',
            data: result
        });

    } catch (error) {

        console.log('Error while retrieving dashboard summary:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve dashboard summary'
        });

    }
};

// Get monthly sales and purchases
const getSalesPurchases = async (req, res) => {

    try {

        const result = await dashboardModel.getSalesPurchases();

        return res.status(200).json({
            success: true,
            message: 'Monthly sales and purchases retrieved successfully',
            data: result
        });

    } catch (error) {

        console.log('Error while retrieving monthly sales and purchases:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve monthly sales and purchases'
        });

    }
};


const getInventoryStatus = async (req, res) => {

    try {

        const result = await dashboardModel.getInventoryStatus();

        return res.status(200).json({
            success: true,
            message: 'Inventory status retrieved successfully',
            data: result
        });

    } catch (error) {

        console.log('Error while retrieving inventory status:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve inventory status'
        });

    }
};


const getRecentActivity = async (req, res) => {

    try {

        const result = await dashboardModel.getRecentActivity();

        return res.status(200).json({
            success: true,
            message: 'Recent activity retrieved successfully',
            data: result
        });

    } catch (error) {

        console.log('Error while retrieving recent activity:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve recent activity'
        });

    }
};

module.exports = {
    getDashboardSummary,
    getSalesPurchases,
    getInventoryStatus,
    getRecentActivity
};
