const pool = require('../config/db');

const getAllStock = async (
    search,
    stockStatus,
    sortBy,
    order,
    page,
    limit
) => {

    let query = `
    SELECT 
        p.product_id,
        p.product_name,
        p.sku,
        p.unit,
        c.category_name,
        p.reorder_level,
        p.current_stock,
        CASE
            WHEN p.current_stock = 0 THEN 'Out of Stock'
            WHEN p.current_stock <= p.reorder_level THEN 'Low Stock'
            ELSE 'In Stock'
        END AS stock_status
    FROM products p
    INNER JOIN categories c
    ON
        p.category_id = c.category_id
    `;

    let values = [];
    let conditions = [];

    if (search) {
        values.push(`%${search}%`);
        
        conditions.push(`( 
            p.product_name ILIKE $${values.length}
            OR p.sku ILIKE $${values.length}
            OR c.category_name ILIKE $${values.length} 
            )`);
    }

    conditions.push('p.is_active = true');

    if (stockStatus === 'low_stock') {

        conditions.push( `
            p.current_stock > 0
            AND p.current_stock <= p.reorder_level
        `);
    }

    if (stockStatus === 'in_stock') {

        conditions.push(`
            p.current_stock > p.reorder_level
        `);
    }

    if (stockStatus === 'out_of_stock') {
        
        conditions.push(`
            p.current_stock = 0
        `);
    }

    if (conditions.length > 0) {

        query += ' WHERE ' + conditions.join(' AND ');
    }

    const allowedSortColumns = [
        'p.product_name',
        'p.sku',
        'c.category_name',
        'p.current_stock',
        'p.reorder_level'
    ];

    const sortColumn = allowedSortColumns.includes(sortBy) ? sortBy : 'p.product_id';

    const sortOrder = order?.toLowerCase() === 'desc' ? 'DESC' : 'ASC';

    query += ` ORDER BY ${sortColumn} ${sortOrder}`;

    const offset = (page - 1) * limit;

    values.push(limit, offset);

    query += ` LIMIT $${values.length - 1} OFFSET $${values.length}`;

    const queryResult = await pool.query(query, values);

    return queryResult.rows;

};

const getStockByProductId = async (productId) => {
    const query = `
    SELECT
        p.product_id,
        p.product_name,
        p.sku,
        c.category_name,
        p.current_stock,
        p.reorder_level,
        p.unit,
        CASE
            WHEN p.current_stock = 0 THEN 'Out of Stock'
            WHEN p.current_stock <= p.reorder_level THEN 'Low Stock'
            ELSE 'In Stock'
        END AS stock_status
    FROM products p
    INNER JOIN categories c
        ON p.category_id = c.category_id
    WHERE p.product_id = $1
    AND p.is_active = true;
    `;

    const queryResult = await pool.query(query,[productId]);

    return queryResult.rows[0];

};

const getStockMovementByProductId = async (productId) => {

    const query = `
    SELECT
        movement_id,
        product_id,
        user_id,
        quantity,
        source_type,
        source_id,
        reason,
        previous_stock,
        new_stock,
        notes,
        created_at
    FROM stock_movements
    WHERE product_id = $1
    ORDER BY created_at DESC, movement_id DESC;
    `;

    const queryResult = await pool.query(query,[productId]);

    return queryResult.rows;
};

const manualAdjustment = async (
    productId,
    adjustmentType,
    quantity,
    reason,
    notes,
    userId
) => {

    let client;
    let transactionStarted = false;

    try {

        if (!Number.isInteger(quantity) || quantity <= 0) {
            throw new Error('Quantity must be a positive integer');
        }

        let query = `
        SELECT 
            product_id,
            current_stock
        FROM products
        WHERE
            product_id = $1
            AND is_active = true
        FOR UPDATE
        `;

        client = await pool.connect();

        await client.query('BEGIN');
        transactionStarted = true;

        const items = (await client.query(query,[productId])).rows[0];

        if (!items) {
            throw new Error('Invalid product id');
        }

        let quantityChange;

        if (adjustmentType === 'increase') {
            quantityChange = quantity;
        } else if (adjustmentType === 'decrease') {

            if (items.current_stock < quantity) {
                throw new Error('Insufficient stock');
            }

            quantityChange = -quantity;
        } else {
            throw new Error('Invalid adjustment type');
        }

        const newStock = items.current_stock + quantityChange;

        let updateQuery = `
        UPDATE products
        SET
            current_stock = $1
        WHERE
            product_id = $2
            AND is_active = true
        `;

        await client.query(updateQuery,[newStock, productId]);

        const movementQuery = `
        INSERT INTO stock_movements (
            product_id,
            user_id,
            quantity,
            source_type,
            source_id,
            reason,
            previous_stock,
            new_stock,
            notes
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9);
        `;

        const movementValues = [
            productId,
            userId,
            quantity,
            'adjustment',
            null,
            reason,
            items.current_stock,
            newStock,
            notes 
        ];

        await client.query(movementQuery, movementValues);

        await client.query('COMMIT');
        transactionStarted = false;

        return {
            product_id: productId,
            previous_stock: items.current_stock,
            quantity,
            adjustment_type: adjustmentType,
            new_stock: newStock,
            status: 'completed'
        };

    } catch (error) {

        if (transactionStarted) {
            await client.query('ROLLBACK');
        }

        throw error;

    } finally {

        if (client) {
            client.release();
        }
    }
} 

module.exports = {
    getAllStock,
    getStockByProductId,
    getStockMovementByProductId,
    manualAdjustment
}