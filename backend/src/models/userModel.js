const pool = require('../config/db');

// Find user using email
const getUserByEmail = async (email) => {

    const query = `
        SELECT user_id, full_name, email, password_hash,
               role, phone_no, is_active, profile_image
        FROM users
        WHERE LOWER(email) = LOWER($1)
    `;

    const result = await pool.query(query, [email]);

    return result.rows[0];
};


// Find user using ID
const getUserById = async (id) => {

    const query = `
        SELECT user_id, full_name, email, role,
               phone_no, is_active, profile_image,
               created_at, last_login
        FROM users
        WHERE user_id = $1
    `;

    const result = await pool.query(query, [id]);

    return result.rows[0];
};


// Create a new user
const createUser = async (
    fullName,
    email,
    passwordHash,
    role,
    phoneNo
) => {

    const query = `
        INSERT INTO users (
            full_name,
            email,
            password_hash,
            role,
            phone_no
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING user_id, full_name, email,
                  role, phone_no, is_active, created_at
    `;

    const values = [
        fullName,
        email,
        passwordHash,
        role,
        phoneNo
    ];

    const result = await pool.query(query, values);

    return result.rows[0];
};


// Update last login time
const updateLastLogin = async (id) => {

    const query = `
        UPDATE users
        SET last_login = CURRENT_TIMESTAMP
        WHERE user_id = $1
        RETURNING last_login
    `;

    const result = await pool.query(query, [id]);

    return result.rows[0];
};

// Get all users
const getAllUsers = async () => {
    const query = `
        SELECT
            user_id,
            full_name,
            email,
            role,
            phone_no,
            is_active,
            profile_image,
            created_at,
            last_login
        FROM users
        ORDER BY user_id ASC
    `;

    const result = await pool.query(query);

    return result.rows;
};

// Update user details
const updateUser = async (
    id,
    fullName,
    email,
    passwordHash,
    phoneNo
) => {

    const query = `
        UPDATE users
        SET
            full_name = $1,
            email = $2,
            password_hash = COALESCE($3, password_hash),
            phone_no = $4
        WHERE user_id = $5
        RETURNING
            user_id, full_name, email,
            role, phone_no, is_active,
            profile_image, created_at
    `;

    const values = [
        fullName,
        email,
        passwordHash,
        phoneNo,
        id
    ];

    const result = await pool.query(query, values);

    return result.rows[0];
};


// Deactivate user
const deactivateUser = async (id) => {

    const query = `
        UPDATE users
        SET is_active = false
        WHERE user_id = $1
        RETURNING
            user_id,
            full_name,
            email,
            role,
            is_active
    `;

    const result = await pool.query(query, [id]);

    return result.rows[0];
};

module.exports = {
    getUserByEmail,
    getUserById,
    createUser,
    updateLastLogin,
    getAllUsers,
    updateUser,
    deactivateUser
};
