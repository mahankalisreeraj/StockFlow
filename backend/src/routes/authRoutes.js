const express = require('express')
const router = express.Router();

const authController = require('../controllers/authController');
const userModel = require('../models/userModel');

router.post('/login',authController.login);

const { authenticateUser } = require('../middleware/authMiddleware');

// Get current logged-in user
router.get('/me', authenticateUser, async (req, res) => {
    try {
        const user = await userModel.getUserById(req.user.userId);

        return res.status(200).json({
            success: true,
            user
        });

    } catch (error) {
        console.error('Get current user error:', error);
        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

module.exports = router;