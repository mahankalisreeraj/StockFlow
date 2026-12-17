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
        if (!fullName || !fullName.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Full name is required'
            });
        }

        // Validate email
        if (!email || !email.trim()) {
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
            phoneNumber ? phoneNumber.trim() : null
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

module.exports = {
    createUser
}