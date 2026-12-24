
const pool = require('../config/db');

// Get all products
const getAllProducts = async (search, category, status, stockStatus, sortBy, order, page, limit) => {
    let query = `
        SELECT
            p.*,
            c.category_name
        FROM products p
        INNER JOIN categories c
        ON p.category_id = c.category_id
        WHERE 1=1
    `;

    let values = [];

    //search filter
    if (search) {
        values.push(`%${search}%`);

        query += `
            AND (
                p.product_name ILIKE $1
                OR p.sku ILIKE $1
                OR c.category_name ILIKE $1
            )
        `;
    }

        //category filter
    if (category) {
        values.push(category);
        query += ` AND p.category_id = $${values.length}`;
    }

    //status filter
    if (status) {
        values.push(status === 'active');
        query += ` AND p.is_active = $${values.length}`;
    }

    //stock status filter
    if (stockStatus === 'low_stock') {
        query += `
            AND p.current_stock > 0
            AND p.current_stock <= p.reorder_level
        `;
    }

    if (stockStatus === 'in_stock') {
        query += `
            AND p.current_stock > p.reorder_level
        `;
    }

    if (stockStatus === 'out_of_stock') {
        query += `
            AND p.current_stock = 0
        `;
    }

    //sorting
    const allowedSortColumns = [
        'product_name',
        'selling_price',
        'purchase_price',
        'current_stock',
        'created_at'
    ];

    const column = allowedSortColumns.includes(sortBy) ? sortBy : 'product_id';

    const direction = order?.toLowerCase() === 'desc' ? 'DESC' : 'ASC';

    query += ` ORDER BY p.${column} ${direction}`;

    //pagination
    const currentPage = Math.max(parseInt(page) || 1, 1);
    const pageLimit = Math.min(Math.max(parseInt(limit) || 10, 1), 100);

    const offset = (currentPage - 1) * pageLimit;

    values.push(pageLimit);
    query += ` LIMIT $${values.length}`;

    values.push(offset);
    query += ` OFFSET $${values.length}`;

    const result = await pool.query(query, values);

    return result.rows;
};


 // Get product by ID
const getProductById = async (id) => {
    const query = `
        SELECT *
        FROM products
        WHERE product_id = $1
        AND is_active = true
    `;

    const result = await pool.query(query, [id]);

    return result.rows[0];
};



// Create a new product
const createProduct = async (productData) => {
    const {
        product_name,
        sku,
        category_id,
        description,
        selling_price,
        purchase_price,
        reorder_level,
        unit
    } = productData;

    const query = `
        INSERT INTO products (
            product_name,
            sku,
            category_id,
            description,
            selling_price,
            purchase_price,
            reorder_level,
            unit
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *
    `;

    const values = [
        product_name,
        sku,
        category_id,
        description,
        selling_price,
        purchase_price,
        reorder_level,
        unit
    ];

    const result = await pool.query(query, values);

    return result.rows[0];
};


const updateProduct = async (id, productData) => {
    const {
        product_name,
        sku,
        category_id,
        description,
        selling_price,
        purchase_price,
        reorder_level,
        unit
    } = productData;

    const query = `
        UPDATE products
        SET
            product_name = $1,
            sku = $2,
            category_id = $3,
            description = $4,
            selling_price = $5,
            purchase_price = $6,
            reorder_level = $7,
            unit = $8,
            updated_at = CURRENT_TIMESTAMP
        WHERE product_id = $9
        AND is_active = true
        RETURNING *
    `;

    const values = [
        product_name,
        sku,
        category_id,
        description,
        selling_price,
        purchase_price,
        reorder_level,
        unit,
        id
    ];

    const result = await pool.query(query, values);

    return result.rows[0];
};


const deleteProduct = async (id) => {
    const query = `
        UPDATE products
        SET
            is_active = false,
            updated_at = CURRENT_TIMESTAMP
        WHERE product_id = $1
        AND is_active = true
        RETURNING *
    `;

    const result = await pool.query(query, [id]);

    return result.rows[0];
};

const checkCategoryExists = async (categoryId) => {
    const query = `
        SELECT category_id
        FROM categories
        WHERE category_id = $1
        AND is_active = true
    `;

    const result = await pool.query(query, [categoryId]);

    return result.rows.length > 0;
};


const checkSkuExists = async (sku, excludeProductId = null) => {
    const query = `
        SELECT product_id
        FROM products
        WHERE LOWER(sku) = LOWER($1)
        AND ($2::integer IS NULL OR product_id <> $2)
    `;

    const result = await pool.query(query, [
        sku,
        excludeProductId
    ]);

    return result.rows.length > 0;
};

module.exports = {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
    checkCategoryExists,
    checkSkuExists
};
