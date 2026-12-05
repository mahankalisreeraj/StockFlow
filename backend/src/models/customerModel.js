const pool = require('../config/db');

// Get all customers
const getAllCustomers = async (
    search,
    status,
    sortBy,
    order,
    page,
    limit
) => {
    let query = `
        SELECT *
        FROM customers
    `;

    let conditions = [];
    let values = [];

    // Search filter
    if (search) {
        values.push(`%${search}%`);

        conditions.push(`
            (
                customer_name ILIKE $${values.length}
                OR email ILIKE $${values.length}
                OR phone_no ILIKE $${values.length}
            )
        `);
    }

    // Status filter
    if (status === 'active') {
        conditions.push(`is_active = true`);
    } else if (status === 'inactive') {
        conditions.push(`is_active = false`);
    }

    // Add WHERE conditions
    if (conditions.length > 0) {
        query += ` WHERE ` + conditions.join(' AND ');
    }

    // Sorting
    const allowedSortColumns = ['customer_name', 'created_at'];

    const sortColumn = allowedSortColumns.includes(sortBy)
        ? sortBy
        : 'customer_id';

    const sortOrder = order === 'desc' ? 'DESC' : 'ASC';

    query += ` ORDER BY ${sortColumn} ${sortOrder}`;

    // Pagination
    const offset = (page - 1) * limit;

    values.push(limit, offset);

    query += `
        LIMIT $${values.length - 1}
        OFFSET $${values.length}
    `;

    const result = await pool.query(query, values);

    return result.rows;
};

// Get customer by ID
const getCustomerById = async (id) => {
    const query = `
        SELECT *
        FROM customers
        WHERE customer_id = $1
    `;

    const result = await pool.query(query, [id]);

    return result.rows[0];
};

// Create customer
const createCustomer = async (
    customer_name,
    email,
    phone_no,
    address
) => {
    const query = `
        INSERT INTO customers (
            customer_name,
            email,
            phone_no,
            address
        )
        VALUES ($1, $2, $3, $4)
        RETURNING *
    `;

    const values = [
        customer_name,
        email,
        phone_no,
        address
    ];

    const result = await pool.query(query, values);

    return result.rows[0];
};

// Update customer
const updateCustomer = async (
    id,
    customer_name,
    email,
    phone_no,
    address
) => {
    const query = `
        UPDATE customers
        SET
            customer_name = $1,
            email = $2,
            phone_no = $3,
            address = $4
        WHERE customer_id = $5
        RETURNING *
    `;

    const values = [
        customer_name,
        email,
        phone_no,
        address,
        id
    ];

    const result = await pool.query(query, values);

    return result.rows[0];
};

// Deactivate customer
const deactivateCustomer = async (id) => {
    const query = `
        UPDATE customers
        SET is_active = false
        WHERE customer_id = $1
        RETURNING *
    `;

    const result = await pool.query(query, [id]);

    return result.rows[0];
};

module.exports = {
    getAllCustomers,
    getCustomerById,
    createCustomer,
    updateCustomer,
    deactivateCustomer  
};