
const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');

const authenticateUser = async (req, res, next) => {

    try {

        // Extract token from Authorization header
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'Access denied. Token is required.'
            });
        }

        const token = authHeader.split(' ')[1];

        if (!process.env.JWT_SECRET) {
            throw new Error('JWT_SECRET is not configured');
        }

        // Verify JWT token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Find user using ID from token
        const user = await userModel.getUserById(decoded.userId);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'User not found.'
            });
        }

        // Check whether account is active
        if (!user.is_active) {
            return res.status(403).json({
                success: false,
                message: 'Account is inactive.'
            });
        }

        // Attach user information to request
        req.user = {
            userId: user.user_id,
            email: user.email,
            role: user.role
        };

        // Continue to next middleware/controller
        next();

    } catch (error) {

        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Token expired. Please login again.'
            });
        }

        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                message: 'Invalid token.'
            });
        }

        console.error('Authentication error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

const authorizeRole = (...allowedRoles) => {

    return (req, res, next) => {

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. You do not have permission.'
            });
        }

        next();
    };
};

module.exports = {
    authenticateUser,
    authorizeRole
};
