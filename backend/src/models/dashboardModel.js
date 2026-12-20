const pool = require('../config/db');

// Get dashboard summary
const getDashboardSummary = async () => {

    const query = `
    SELECT

        -- Total sales revenue from completed sales
        (
            SELECT COALESCE(SUM(total_amount), 0)
            FROM sales
            WHERE status = 'completed'
        ) AS total_sales,

        -- Total purchase expenditure from completed purchases
        (
            SELECT COALESCE(SUM(total_amount), 0)
            FROM purchases
            WHERE status = 'completed'
        ) AS total_purchases,

        -- Total active products
        (
            SELECT COUNT(*)
            FROM products
            WHERE is_active = true
        ) AS total_products,

        -- Products with sufficient stock
        (
            SELECT COUNT(*)
            FROM products
            WHERE is_active = true
            AND current_stock > reorder_level
        ) AS in_stock_items,

        -- Products with low stock
        (
            SELECT COUNT(*)
            FROM products
            WHERE is_active = true
            AND current_stock > 0
            AND current_stock <= reorder_level
        ) AS low_stock_items,

        -- Products with zero stock
        (
            SELECT COUNT(*)
            FROM products
            WHERE is_active = true
            AND current_stock = 0
        ) AS out_of_stock_items;

    `;

    const queryResult = await pool.query(query);

    const result = queryResult.rows[0];

    return {
        totalSales: result.total_sales,
        totalPurchases: result.total_purchases,
        totalProducts: Number(result.total_products),
        inStockItems: Number(result.in_stock_items),
        lowStockItems: Number(result.low_stock_items),
        outOfStockItems: Number(result.out_of_stock_items)
    };
};

// Get monthly sales and purchases for the last 6 months
const getSalesPurchases = async () => {

    const query = `
    WITH months AS (
        SELECT generate_series(
            DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '5 months',
            DATE_TRUNC('month', CURRENT_DATE),
            INTERVAL '1 month'
        ) AS month
    ),

    monthly_sales AS (
        SELECT
            DATE_TRUNC('month', sale_date) AS month,
            SUM(total_amount) AS sales
        FROM sales
        WHERE status = 'completed'
        GROUP BY DATE_TRUNC('month', sale_date)
    ),

    monthly_purchases AS (
        SELECT
            DATE_TRUNC('month', purchase_date) AS month,
            SUM(total_amount) AS purchases
        FROM purchases
        WHERE status = 'completed'
        GROUP BY DATE_TRUNC('month', purchase_date)
    )

    SELECT
        TO_CHAR(m.month, 'YYYY-MM') AS month,
        COALESCE(ms.sales, 0) AS sales,
        COALESCE(mp.purchases, 0) AS purchases

    FROM months m

    LEFT JOIN monthly_sales ms ON ms.month = m.month
    LEFT JOIN monthly_purchases mp ON mp.month = m.month

    ORDER BY m.month;
    `;

    const queryResult = await pool.query(query);

    return queryResult.rows;
};


 // Get inventory status summary
const getInventoryStatus = async () => {

    const query = `
    SELECT

        COUNT(*) FILTER (
            WHERE current_stock > reorder_level
        ) AS in_stock,

        COUNT(*) FILTER (
            WHERE current_stock > 0
            AND current_stock <= reorder_level
        ) AS low_stock,

        COUNT(*) FILTER (
            WHERE current_stock = 0
        ) AS out_of_stock

    FROM products
    WHERE is_active = true;
    `;

    const queryResult = await pool.query(query);

    const result = queryResult.rows[0];

    return {
        inStock: Number(result.in_stock),
        lowStock: Number(result.low_stock),
        outOfStock: Number(result.out_of_stock)
    };
};


const getRecentActivity = async () => {

    const query = `
    SELECT *
    FROM (
        -- Recent sales
        SELECT
            'Sale' AS activity_type,
            sale_id AS transaction_id,
            sale_date AS transaction_date,
            total_amount AS amount,
            status,
            created_at
        FROM sales

        UNION ALL

        -- Recent purchases
        SELECT
            'Purchase' AS activity_type,
            purchase_id AS transaction_id,
            purchase_date AS transaction_date,
            total_amount AS amount,
            status,
            created_at
        FROM purchases

    ) AS activities

    ORDER BY created_at DESC
    LIMIT 10;
    `;

    const queryResult = await pool.query(query);

    return queryResult.rows;
};


module.exports = {
    getDashboardSummary,
    getSalesPurchases,
    getInventoryStatus,
    getRecentActivity
};
