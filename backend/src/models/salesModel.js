
const pool = require('../config/db');

const getAllSales = async (
    search,
    customerId,
    status,
    paymentStatus,
    sortBy,
    order,
    page,
    limit
) => {

    let query = `
        SELECT
            s.*,
            c.customer_name
        FROM sales s
        LEFT JOIN customers c
            ON s.customer_id = c.customer_id
    `;

    let values = [];
    let conditions = [];

    // Search
    if (search) {
        values.push(`%${search}%`);

        conditions.push(`(
            c.customer_name ILIKE $${values.length}
            OR s.reference_number ILIKE $${values.length}
        )`);
    }

    // Payment status filter
    if (paymentStatus) {
        values.push(paymentStatus);
        conditions.push(`s.payment_status = $${values.length}`);
    }

    // Sale status filter
    if (status) {
        values.push(status);
        conditions.push(`s.status = $${values.length}`);
    }

    // Customer ID filter
    if (customerId) {
        values.push(customerId);
        conditions.push(`s.customer_id = $${values.length}`);
    }

    // WHERE conditions
    if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(' AND ');
    }

    // Sorting
    const allowedSortColumns = [
        's.sale_date',
        's.total_amount',
        's.created_at'
    ];

    const sortColumn = allowedSortColumns.includes(sortBy)
        ? sortBy
        : 's.sale_id';

    const sortOrder = order === 'desc' ? 'DESC' : 'ASC';

    query += ` ORDER BY ${sortColumn} ${sortOrder}`;

    // Pagination
    const offset = (page - 1) * limit;

    values.push(limit, offset);

    query += ` LIMIT $${values.length - 1} OFFSET $${values.length}`;

    const result = await pool.query(query, values);

    return result.rows;
};


const getSaleById = async (id) => {

    const query = `
        SELECT
            s.sale_id,
            c.customer_name,
            s.sale_date,
            s.subtotal AS sale_subtotal,
            s.discount,
            s.tax_amount,
            s.total_amount,
            s.status,
            s.payment_status,
            s.reference_number,
            s.notes,
            si.sale_item_id,
            si.product_id,
            p.product_name,
            p.sku,
            si.quantity,
            si.unit_price,
            si.subtotal AS item_subtotal
        FROM sales s
        INNER JOIN sale_items si
            ON s.sale_id = si.sale_id
        LEFT JOIN customers c
            ON s.customer_id = c.customer_id
        INNER JOIN products p
            ON p.product_id = si.product_id
        WHERE s.sale_id = $1
    `;

    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
        return null;
    }

    const sale = result.rows[0];

    const items = result.rows.map(row => ({
        sale_item_id: row.sale_item_id,
        product_id: row.product_id,
        product_name: row.product_name,
        sku: row.sku,
        quantity: row.quantity,
        unit_price: row.unit_price,
        subtotal: row.item_subtotal
    }));

    return {
        sale_id: sale.sale_id,
        customer_name: sale.customer_name,
        sale_date: sale.sale_date,
        total_amount: sale.total_amount,
        subtotal: sale.sale_subtotal,
        discount: sale.discount,
        tax_amount: sale.tax_amount,
        status: sale.status,
        payment_status: sale.payment_status,
        reference_number: sale.reference_number,
        notes: sale.notes,
        items
    };

};


const createSale = async (saleData) => {

    let client;
    let transactionStarted = false;

    try {

        const {
            customer_id,
            sale_date,
            notes,
            created_by,
            discount = 0,
            tax_amount = 0,
            payment_terms,
            reference_number,
            items
        } = saleData;

        // Validate items
        if (!Array.isArray(items) || items.length === 0) {
            throw new Error("At least one sale item is required");
        }

        const productIds = items.map(item => item.product_id);

        if (new Set(productIds).size !== productIds.length) {
            throw new Error("Duplicate products are not allowed");
        }

        // Validate each item
        for (const item of items) {
            if (
                !Number.isInteger(item.product_id) ||
                !Number.isInteger(item.quantity) ||
                item.quantity <= 0 ||
                !Number.isFinite(item.unit_price) ||
                item.unit_price < 0
            ) {
                throw new Error("Invalid sale item details");
            }
        }

        // Calculate subtotal
        const subtotal = items.reduce((sum, item) => {
            return sum + (item.quantity * item.unit_price);
        }, 0);

        // Validate discount and tax
        if (
            !Number.isFinite(discount) ||
            discount < 0 ||
            !Number.isFinite(tax_amount) ||
            tax_amount < 0
        ) {
            throw new Error("Invalid discount or tax amount");
        }

        if (discount > subtotal) {
            throw new Error("Discount cannot exceed subtotal");
        }

        // Calculate total
        const total_amount = subtotal - discount + tax_amount;

        // Connect and begin transaction
        client = await pool.connect();

        await client.query('BEGIN');
        transactionStarted = true;

        // Insert sale
        const query = `
            INSERT INTO sales (
                customer_id,
                sale_date,
                total_amount,
                status,
                notes,
                created_by,
                subtotal,
                discount,
                tax_amount,
                payment_terms,
                reference_number,
                payment_status
            ) VALUES (
                $1, $2, $3, $4, $5, $6,
                $7, $8, $9, $10, $11, $12
            )
            RETURNING sale_id
        `;

        const values = [
            customer_id || null,
            sale_date,
            total_amount,
            'pending',
            notes,
            created_by,
            subtotal,
            discount,
            tax_amount,
            payment_terms,
            reference_number,
            'pending'
        ];

        const queryResult = await client.query(query, values);

        const saleId = queryResult.rows[0].sale_id;

        // Insert sale items
        const itemQuery = `
            INSERT INTO sale_items (
                sale_id,
                product_id,
                quantity,
                unit_price,
                subtotal
            ) VALUES ($1, $2, $3, $4, $5)
        `;

        for (const item of items) {

            const itemSubtotal = item.quantity * item.unit_price;

            const itemValues = [
                saleId,
                item.product_id,
                item.quantity,
                item.unit_price,
                itemSubtotal
            ];

            await client.query(itemQuery, itemValues);
        }

        // Commit transaction
        await client.query('COMMIT');
        transactionStarted = false;

        return {
            sale_id: saleId,
            subtotal,
            discount,
            tax_amount,
            total_amount,
            status: 'pending',
            payment_status: 'pending'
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
};

const completeSale = async (saleId, userId) => {

    let client;
    let transactionStarted = false;

    try{

        let query = `
        SELECT 
            sale_id,
            status
        FROM sales
        WHERE
            sale_id = $1
        FOR UPDATE
        `;

        if (!Number.isInteger(Number(saleId)) || Number(saleId) <= 0) {
            throw new Error('Invalid sale ID');
        }

        if (!Number.isInteger(Number(userId)) || Number(userId) <= 0) {
            throw new Error('Invalid user ID');
        }

        client = await pool.connect();

        await client.query('BEGIN');
        transactionStarted = true;

        const queryResult = await client.query(query,[saleId]);

        if (queryResult.rows.length == 0){
            throw new Error('Sale not found');
        }

        const saleRecord = queryResult.rows[0];

        if (saleRecord.status !== 'pending') {
            throw new Error('Only pending sale can be completed!');
        }

        const itemQuery = `
        SELECT
            p.product_id,
            p.current_stock,
            s.quantity
        FROM products p
        INNER JOIN sale_items s
        ON s.product_id = p.product_id
        WHERE
            s.sale_id = $1
        ORDER BY p.product_id
        FOR UPDATE OF p
        `;

        const items = (await client.query(itemQuery,[saleId])).rows;

        if (items.length === 0) {
            throw new Error('No item found for sale')
        }

        const updateStockQuery = `
        UPDATE products
        SET
            current_stock = $1
        WHERE
            product_id = $2
        `;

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

        const updateStatusQuery = `
        UPDATE sales
        SET 
            status = 'completed'
        WHERE
            sale_id = $1
        `;

        for (const item of items){
            if (item.current_stock < item.quantity) {
                throw new Error('Stock is not sufficient for completion of sale');
            }

            const newStock = item.current_stock - item.quantity;

            await client.query(updateStockQuery,[newStock,item.product_id]);

            const movementValues = [
                item.product_id,
                userId,
                item.quantity,
                'sale',
                saleId,
                'Sale completed',
                item.current_stock,
                newStock,
                null
            ];

            await client.query(movementQuery,movementValues);

        }

        const updateStatusResult = await client.query(updateStatusQuery,[saleId]);

        if (updateStatusResult.rowCount === 0) {

            throw new Error('Sale completion failed');

        }

        await client.query('COMMIT');
        transactionStarted = false;

        return {
            sale_id : saleId,
            status: 'completed',
            message: 'Sale completed successfully'
        };

    } catch (error) {

        if (transactionStarted) {
            await client.query('ROLLBACK');
        }

        throw error;

    } finally {

        if(client) {
            client.release();
        }
    }
}

const cancelSale = async (saleId) => {

    let client;
    let transactionStarted = false;

    try {

        let query = `
        SELECT 
            sale_id,
            status
        FROM sales
        WHERE
            sale_id = $1
        FOR UPDATE
        `;

        client = await pool.connect();
        
        await client.query('BEGIN');
        transactionStarted = true;

        const queryResult = await client.query(query,[saleId]);

        if (queryResult.rows.length === 0) {
            throw new Error("Sale not found");
        }

        const sale = queryResult.rows[0];

        if (sale.status !== 'pending') {
            throw new Error("Only pending sale can be cancelled");
        }

        const updateQuery = `
        UPDATE sales
        SET 
            status = 'cancelled'
        WHERE
            sale_id = $1
        `;

        const updateQueryResult = await client.query(updateQuery,[saleId]);

        if (updateQueryResult.rowCount === 0){
            throw new Error('Cancellation of sale failed');
        }

        await client.query('COMMIT');
        transactionStarted = false;

        return {
            sale_id: saleId,
            status: 'cancelled',
            message: 'Sale cancelled successfully'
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
};

const updateSale = async (
    saleId,
    customerId,
    saleDate,
    discount,
    taxAmount,
    paymentTerms,
    referenceNumber,
    notes,
    items
) => {

    let client;
    let transactionStarted = false;
    try {

        if (!Array.isArray(items) || items.length === 0) {
            throw new Error("At least one sale item is required");
        }

        const productIds = items.map(item => item.product_id);

        if (new Set(productIds).size !== productIds.length) {
            throw new Error("Duplicate products are not allowed");
        }

        for (const item of items) {
            if (
                !Number.isInteger(item.product_id) ||
                !Number.isInteger(item.quantity) ||
                item.quantity <= 0 ||
                !Number.isFinite(item.unit_price) ||
                item.unit_price < 0
            ) {
                throw new Error("Invalid sale item details");
            }
        }

        const subtotal = items.reduce((sum, item) => {
            return sum + (item.quantity * item.unit_price);
        }, 0);

        if (
            !Number.isFinite(discount) ||
            discount < 0 ||
            !Number.isFinite(taxAmount) ||
            taxAmount < 0
        ) {
            throw new Error("Invalid discount or tax amount");
        }

        if (discount > subtotal) {
            throw new Error("Discount cannot exceed subtotal");
        }

        const total_amount = subtotal - discount + taxAmount;


        let query = `
        SELECT
            sale_id,
            status
        FROM sales
        WHERE
            sale_id = $1
        FOR UPDATE
        `;

        client = await pool.connect();

        await client.query('BEGIN');
        transactionStarted = true;

        const queryResult = await client.query(query,[saleId]);

        if (queryResult.rows.length === 0 ) {
            throw new Error('Sale not found');
        }

        const sale = queryResult.rows[0];

        if (sale.status !== 'pending') {
            throw new Error('Only pending sales can be updated');
        }

        const updateQuery = `
        UPDATE sales
        SET
            customer_id = $1,
            sale_date = $2,
            subtotal = $3,
            discount = $4,
            tax_amount = $5,
            total_amount = $6,
            payment_terms = $7,
            reference_number = $8,
            notes = $9
        WHERE
            sale_id = $10
        `;

        const updateValues = [
            customerId || null ,
            saleDate,
            subtotal,
            discount,
            taxAmount,
            total_amount,
            paymentTerms,
            referenceNumber,
            notes,
            saleId
        ];

        await client.query(updateQuery,updateValues);

        const deleteQuery = `
            DELETE FROM sale_items
            WHERE sale_id = $1
        `;

        await client.query(deleteQuery, [saleId]);

        const itemQuery = `
            INSERT INTO sale_items (
                sale_id,
                product_id,
                quantity,
                unit_price,
                subtotal
            )
            VALUES ($1, $2, $3, $4, $5)
        `;

        for (const item of items) {

            const itemSubtotal = item.quantity * item.unit_price;

            const itemValues = [
                saleId,
                item.product_id,
                item.quantity,
                item.unit_price,
                itemSubtotal
            ];

            await client.query(itemQuery, itemValues);
        }

        await client.query('COMMIT');
        transactionStarted = false;

        return {
            sale_id: saleId,
            subtotal,
            discount,
            taxAmount,
            total_amount,
            message: "Sale updated successfully"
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
};

module.exports = {
    getAllSales,
    getSaleById,
    createSale,
    completeSale,
    cancelSale,
    updateSale
};
