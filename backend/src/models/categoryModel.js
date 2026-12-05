
const pool = require('../config/db');

// Get all categories
const getAllCategories = async (search, status, sortBy, order, page, limit) => {
    let query = `
        SELECT *
        FROM categories
    `;

    let conditions = [];
    let values = [];

    if (search) {
        values.push(`%${search}%`);
        conditions.push(`category_name ILIKE $${values.length}`);
    }

    if (status === 'active') {
        conditions.push('is_active = true');
    } else if (status === 'inactive') {
        conditions.push('is_active = false');
    }

    if (conditions.length > 0) {
        query += ` WHERE ${conditions.join(' AND ')}`;
    }

    const countQuery = `
    SELECT COUNT(*)
    FROM categories
    ${conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''}
    `;

    const countResult = await pool.query(countQuery, values);

    const totalRecords = Number(countResult.rows[0].count);

    const allowedSortColumns = ['category_name', 'created_at'];

    const sortColumn = allowedSortColumns.includes(sortBy)
        ? sortBy
        : 'category_id';

    const sortOrder = order === 'desc' ? 'DESC' : 'ASC';

    query += ` ORDER BY ${sortColumn} ${sortOrder}`;

    const pageNumber = Math.max(parseInt(page) || 1, 1);
    const pageSize = Math.min(Math.max(parseInt(limit) || 10, 1), 100);

    const offset = (pageNumber - 1) * pageSize;

    query += ` LIMIT $${values.length + 1} OFFSET $${values.length + 2}`;

    values.push(pageSize, offset);

    const result = await pool.query(query, values);

    return {
    categories: result.rows,
    totalRecords
    };
};


// Create a new category
const createCategory = async (categoryName, description) => {
    const query = `
        INSERT INTO categories (category_name, description)
        VALUES ($1, $2)
        RETURNING *
    `;

    const result = await pool.query(query, [categoryName, description]);

    return result.rows[0];
};

//update a new category
const updateCategory = async (categoryId, categoryName, description) => {
    const query = `
        UPDATE categories
        SET category_name = $2, description = $3
        WHERE category_id = $1
        RETURNING *
    `;

    const result = await pool.query(query, [categoryId, categoryName, description]);

    return result.rows[0];
};


const deactivateCategory = async (categoryId) => {
    const query = `
        UPDATE categories
        SET is_active = false
        WHERE category_id = $1
        RETURNING *
    `;

    const result = await pool.query(query, [categoryId]);

    return result.rows[0];
};

module.exports = {
    getAllCategories,
    createCategory,
    updateCategory,
    deactivateCategory
};
