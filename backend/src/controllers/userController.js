const userModel = require('../models/userModel');
const pool = require('../config/db');
const bcrypt = require('bcrypt');

const createUser = async (req, res) => {

    try{
        const {
            fullName,
            email,
            password,
            phoneNumber
        } = req.body;

        // Validate full name
        if (typeof fullName !== 'string' || !fullName.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Full name is required'
            });
        }

        // Validate email
        if (typeof email !== 'string' || !email.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Email is required'
            });
        }

        // Validate password
        if (typeof password !== 'string' || password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Password must contain at least 8 characters'
            });
        }

        // Validate phone number (optional)
        if (
            phoneNumber &&
            !/^\d{10,15}$/.test(String(phoneNumber).trim())
        ) {
            return res.status(400).json({
                success: false,
                message: 'Phone number must contain 10 to 15 digits'
            });
        }

        let query = `
        SELECT 
            user_id
        FROM users
        WHERE
            LOWER(email) = LOWER($1)
        `;

        const queryResult = (await pool.query(query, [email])).rows;

        if( queryResult.length > 0){
            return res.status(409).json({
                success: false,
                message: ' Email already exists'
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const user = await userModel.createUser(
            fullName.trim(),
            email.trim().toLowerCase(),
            passwordHash,
            'user',
            phoneNumber ? String(phoneNumber).trim() : null
        );

        return res.status(201).json({
            success: true,
            message:'User created ',
            data: user 
        });

    } catch (error) {
        console.log('Error while creating user:',error.message)

        return res.status(500).json({
            success: false,
            message: 'Failed to create user '
        });
    } 
};

// Get all users (Admin only)
const getAllUsers = async (req, res) => {

    try {

        // Fetch all users from database
        const users = await userModel.getAllUsers();

        return res.status(200).json({
            success: true,
            count: users.length,
            data: users
        });

    } catch (error) {

        console.error('Error while fetching users:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch users'
        });
    }
};

// Get user by ID (Admin only)
const getUserById = async (req, res) => {

    try {

        const { id } = req.params;

        // Validate user ID
        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid user ID'
            });
        }

        // Fetch user from database
        const user = await userModel.getUserById(id);

        // Check whether user exists
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        return res.status(200).json({
            success: true,
            data: user
        });

    } catch (error) {

        console.error('Error while fetching user:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch user'
        });
    }
};

// Update user details (Admin only)
const updateUser = async (req, res) => {

    try {

        const { id } = req.params;
        const {
            fullName,
            email,
            password,
            phoneNumber
        } = req.body;

        // Validate user ID
        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid user ID'
            });
        }

        // Check whether user exists
        const existingUser = await userModel.getUserById(id);

        if (!existingUser) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Validate full name
        if (typeof fullName !== 'string' || !fullName.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Full name is required'
            });
        }

        // Validate email
        if (typeof email !== 'string' || !email.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Email is required'
            });
        }

        // Validate password (optional)
        if (
            password !== undefined &&
            (typeof password !== 'string' || password.length < 8)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Password must contain at least 8 characters'
            });
        }

        // Validate phone number (optional)
        if (
            phoneNumber &&
            !/^\d{10,15}$/.test(String(phoneNumber).trim())
        ) {
            return res.status(400).json({
                success: false,
                message: 'Phone number must contain 10 to 15 digits'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Check whether email is already used by another user
        const emailQuery = `
            SELECT user_id
            FROM users
            WHERE LOWER(email) = LOWER($1)
            AND user_id != $2
        `;

        const emailResult = await pool.query(
            emailQuery,
            [normalizedEmail, id]
        );

        if (emailResult.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Email already exists'
            });
        }

        // Hash new password only if provided
        let passwordHash = null;

        if (password !== undefined) {
            passwordHash = await bcrypt.hash(password, 12);
        }

        // Update user
        const updatedUser = await userModel.updateUser(
            id,
            fullName.trim(),
            normalizedEmail,
            passwordHash,
            phoneNumber ? String(phoneNumber).trim() : null
        );

        return res.status(200).json({
            success: true,
            message: 'User updated successfully',
            data: updatedUser
        });

    } catch (error) {

        console.error('Error while updating user:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to update user'
        });
    }
};

// Deactivate user (Admin only)
const deactivateUser = async (req, res) => {

    try {

        const { id } = req.params;

        // Validate user ID
        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid user ID'
            });
        }

        // Check whether user exists
        const existingUser = await userModel.getUserById(id);

        if (!existingUser) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Check whether user is already inactive
        if (!existingUser.is_active) {
            return res.status(400).json({
                success: false,
                message: 'User is already deactivated'
            });
        }

        // Deactivate user
        const deactivatedUser = await userModel.deactivateUser(id);

        return res.status(200).json({
            success: true,
            message: 'User deactivated successfully',
            data: deactivatedUser
        });

    } catch (error) {

        console.error('Error while deactivating user:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to deactivate user'
        });
    }
};

module.exports = {
    createUser,
    getAllUsers,
    getUserById,
    updateUser,
    deactivateUser
}