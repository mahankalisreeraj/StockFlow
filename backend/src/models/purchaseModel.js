const pool = require('../config/db');

const getAllPurchases = async (
    search,
    supplierId,
    purchaseStatus,
    paymentStatus,
    sortBy,
    order,
    page,
    limit
) => {

    let query = `
    SELECT
    p.*,
    s.supplier_name
    FROM purchases p
    INNER JOIN suppliers s
    ON p.supplier_id = s.supplier_id
    `;

    let values = [];
    let conditions = [];

    //search
    if (search) {
        values.push(`%${search}%`);
        conditions.push(`
            (
                s.supplier_name ILIKE $${values.length}
                OR p.reference_number ILIKE $${values.length}
            )`
        );
    }

    //payment status filter
    if (paymentStatus) {
        values.push(paymentStatus);
        conditions.push(`p.payment_status = $${values.length}`);
    } 

    //purchase status filter
    if(purchaseStatus) {
        values.push(purchaseStatus);
        conditions.push(`p.status = $${values.length}`);
    }

    //supplierId filter
    if (supplierId) {
        values.push(supplierId);
        conditions.push(`p.supplier_id = $${values.length}`);
    }

    if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(' AND ');
    }

    //sorting
    const allowedSortColumns = ['p.purchase_date', 'p.total_amount', 'p.created_at'];

    const sortColumn = allowedSortColumns.includes(sortBy) ? sortBy : 'p.purchase_id';

    const sortOrder = order === 'desc' ? 'DESC' : 'ASC';

    query += ` ORDER BY ${sortColumn} ${sortOrder}`;

    //pagination
    const offset = (page - 1) * limit;

    query += ` LIMIT $${values.length + 1} OFFSET $${values.length + 2}`;
    
    values.push(limit, offset);

    const result = await pool.query(query, values);

    return result.rows;

}

const getPurchaseById = async (id) => {

    let query = `
    SELECT
        p.purchase_id,
        s.supplier_name,
        p.purchase_date,
        p.total_amount,
        p.status,
        p.payment_status,
        p.subtotal AS purchase_subtotal,
        p.discount,
        p.tax_amount,
        pi.purchase_item_id,
        pr.product_id,
        pr.product_name,
        pr.sku,
        pi.quantity,
        pi.unit_cost,
        pi.subtotal AS item_subtotal
    FROM purchases p
    INNER JOIN suppliers s
        ON p.supplier_id = s.supplier_id
    LEFT JOIN purchase_items pi
        ON p.purchase_id = pi.purchase_id
    LEFT JOIN products pr
        ON pi.product_id = pr.product_id
    WHERE p.purchase_id = $1
    `;

    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
    return null;
    }

    const purchase = result.rows[0];

    const items = result.rows
    .filter(row => row.purchase_item_id !== null)
    .map(row => ({
        purchase_item_id: row.purchase_item_id,
        product_id: row.product_id,
        product_name: row.product_name,
        sku: row.sku,
        quantity: row.quantity,
        unit_cost: row.unit_cost,
        subtotal: row.item_subtotal
    }));

    return {
        purchase_id: purchase.purchase_id,
        supplier_name: purchase.supplier_name,
        purchase_date: purchase.purchase_date,
        total_amount: purchase.total_amount,
        subtotal: purchase.purchase_subtotal,
        discount: purchase.discount,
        tax_amount: purchase.tax_amount,
        status: purchase.status,
        payment_status: purchase.payment_status,
        items
    };

}; 

const createPurchase = async (purchaseData, userId) => {

    let client;
    let transactionStarted = false;

    try {

        const {
            supplier_id,
            purchase_date,
            discount = 0,
            tax_amount = 0,
            payment_terms,
            reference_number,
            notes,
            items
        } = purchaseData;

        if (!Array.isArray(items) || items.length === 0) {
            throw new Error("At least one purchase item is required");
        }

        
        const subtotal = items.reduce((sum, item) => {
            return sum + (item.quantity * item.unit_cost);
        }, 0);

        const total_amount = subtotal - discount + tax_amount;

        if (
            !Number.isFinite(discount) ||
            discount < 0 ||
            !Number.isFinite(tax_amount) ||
            tax_amount < 0
        ) {
            throw new Error("Invalid discount or tax amount");
        }

        if (discount >  subtotal) {
            throw new Error("Discount cannot exceed subtotal");
        }

        let query = `
            INSERT INTO purchases (
                supplier_id,
                purchase_date,
                subtotal,
                discount,
                tax_amount,
                total_amount,
                status,
                notes,
                created_by,
                reference_number,
                payment_status,
                payment_terms
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) 
            RETURNING purchase_id
        `;

        const values = [
            supplier_id,
            purchase_date,
            subtotal,
            discount,
            tax_amount,
            total_amount,
            'pending',
            notes,
            userId,
            reference_number,
            'pending',
            payment_terms
        ];

        client = await pool.connect();
        
        // Start transaction
        await client.query('BEGIN');
        transactionStarted = true;

        //Insert purchase header
        const result = await client.query(query, values);

        const purchaseId = result.rows[0].purchase_id;

        const itemQuery = `
                INSERT INTO purchase_items (
                    purchase_id,
                    product_id,
                    quantity,
                    unit_cost,
                    subtotal
                ) VALUES ($1, $2, $3, $4, $5)
                `;

        //Insert purchase items
        for (const item of items) {
            if (
                !Number.isInteger(item.product_id) ||
                !Number.isInteger(item.quantity) ||
                item.quantity <= 0 ||
                !Number.isFinite(item.unit_cost) ||
                item.unit_cost < 0
            ) {
                throw new Error("Invalid purchase item details");
            }

            const itemSubtotal = item.quantity * item.unit_cost;
                
            const itemValues = [
                purchaseId,
                item.product_id,
                item.quantity,
                item.unit_cost,
                itemSubtotal
            ];

            await client.query(itemQuery, itemValues);
        }

        // Save all changes
        await client.query('COMMIT');

        transactionStarted = false;

        return {
            purchase_id: purchaseId,
            subtotal,
            discount,
            tax_amount,
            total_amount
        };

    } catch (error) {

        // Cancel all changes if something fails
        if (transactionStarted) {
            await client.query('ROLLBACK');
        }

        throw error;

    } finally {

        // Release database connection
        if (client) {
            client.release();
        }

    }
};


const receivePurchase = async (purchaseId, userId) => {

    let client;
    let transactionStarted = false;

    try {

        client = await pool.connect();

        // Start transaction
        await client.query('BEGIN');
        transactionStarted = true;

        let query = `
            SELECT purchase_id, status
            FROM purchases
            WHERE purchase_id = $1
            FOR UPDATE
        `;

        const result = await client.query(query, [purchaseId]);

        if (result.rows.length === 0) {
            throw new Error("Purchase not found");
        }

        const purchase = result.rows[0];

        if (purchase.status !== 'pending') {
            throw new Error("Only pending purchases can be received");
        }

        const itemQuery = `
        SELECT
            product_id,
            quantity
        FROM purchase_items
        WHERE purchase_id = $1;
        `;

        const itemsResult = await client.query(itemQuery, [purchaseId]);
        const items = itemsResult.rows;
        if (items.length === 0) {
            throw new Error("Purchase has no items");
        }

        const currentStockQuery = `
        SELECT current_stock
        FROM products
        WHERE product_id = $1
        FOR UPDATE ;
        `;

        const updateStockQuery = `
        UPDATE products
        SET 
            current_stock = $1
        WHERE
            product_id = $2;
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

        for (const item of items) {

            const stockResult = await client.query(currentStockQuery,[item.product_id]);
            if (stockResult.rows.length === 0) {
                throw new Error("Product not found");
            }

            const previousStock = stockResult.rows[0].current_stock;

            const newStock = previousStock + item.quantity;

            await client.query(updateStockQuery,[newStock,item.product_id]);

            const movementValues = [
                item.product_id,
                userId,
                item.quantity,
                'purchase',
                purchaseId,
                'Stock received',
                previousStock,
                newStock,
                'Stock received from supplier'
            ];

            await client.query(movementQuery,movementValues);

        }

        const updateQuery = `
        UPDATE purchases
        SET
            status = 'completed',
            received_at = CURRENT_TIMESTAMP
        WHERE purchase_id = $1
        RETURNING purchase_id;
        `;

        const update = await client.query(updateQuery,[purchaseId])

        if (update.rowCount === 0) {
            throw new Error("Purchase update failed");
        }

        await client.query('COMMIT');
        transactionStarted = false;

        return {
            purchase_id: purchaseId,
            status: 'completed',
            message: 'Purchase received successfully'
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


const cancelPurchase = async (purchaseId) => {

    let client;
    let transactionStatus = false;

    try {

        client = await pool.connect();

        await client.query("BEGIN");
        transactionStatus = true;

        const query = `
            SELECT status
            FROM purchases
            WHERE purchase_id = $1
            FOR UPDATE
        `;

        const queryResult = await client.query(query, [purchaseId]);

        // Check whether purchase exists
        if (queryResult.rows.length === 0) {
            throw new Error("Purchase not found");
        }

        const purchase = queryResult.rows[0];

        // Only pending purchases can be cancelled
        if (purchase.status !== 'pending') {
            throw new Error("Only pending purchases can be cancelled");
        }

        const updateQuery = `
            UPDATE purchases
            SET status = 'cancelled'
            WHERE purchase_id = $1
        `;

        const updateQueryResult = await client.query(updateQuery, [purchaseId]);

        if (updateQueryResult.rowCount === 0) {
            throw new Error("Cancellation of purchase failed");
        }

        await client.query("COMMIT");
        transactionStatus = false;

        return {
            purchase_id: purchaseId,
            status: 'cancelled',
            message: 'Purchase cancelled successfully'
        };

    } catch (error) {

        if (transactionStatus) {
            await client.query("ROLLBACK");
        }

        throw error;

    } finally {

        if (client) {
            client.release();
        }

    }
};


const updatePurchase = async (
    supplierId,
    purchaseDate,
    discount = 0,
    tax_amount = 0,
    payment_terms,
    reference_number,
    notes,
    items,
    purchaseId
) => {

    let client;
    let transactionStatus = false;

    try {

        // Step 1: Validate items
        if (!Array.isArray(items) || items.length === 0) {
            throw new Error("At least one purchase item is required");
        }

        for (const item of items) {
            if (
                !Number.isInteger(item.product_id) ||
                !Number.isInteger(item.quantity) ||
                item.quantity <= 0 ||
                !Number.isFinite(item.unit_cost) ||
                item.unit_cost < 0
            ) {
                throw new Error("Invalid purchase item details");
            }
        }

            // Step 2: Calculate subtotal and total
            const subtotal = items.reduce((sum, item) => {
                return sum + (item.quantity * item.unit_cost);
            }, 0);

            const total_amount = subtotal - discount + tax_amount;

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

        // Step 3: Connect and start transaction
        client = await pool.connect();

        await client.query('BEGIN');
        transactionStatus = true;

        // Step 4: Check purchase status
        const query = `
            SELECT status
            FROM purchases
            WHERE purchase_id = $1
            FOR UPDATE
        `;

        const queryResult = await client.query(query, [purchaseId]);

        if (queryResult.rows.length === 0) {
            throw new Error("Purchase not found");
        }

        const purchase = queryResult.rows[0];

        if (purchase.status !== 'pending') {
            throw new Error(
                "Only pending purchases can be updated"
            );
        }

        // Step 5: Update purchase details
        const updateQuery = `
            UPDATE purchases
            SET
                supplier_id = $1,
                purchase_date = $2,
                discount = $3,
                tax_amount = $4,
                payment_terms = $5,
                reference_number = $6,
                notes = $7,
                subtotal = $8,
                total_amount = $9
            WHERE purchase_id = $10
        `;

        const updateValues = [
            supplierId,
            purchaseDate,
            discount,
            tax_amount,
            payment_terms,
            reference_number,
            notes,
            subtotal,
            total_amount,
            purchaseId
        ];

        await client.query(updateQuery, updateValues);

        // Step 6: Delete existing purchase items
        const deleteQuery = `
            DELETE FROM purchase_items
            WHERE purchase_id = $1
        `;

        await client.query(deleteQuery, [purchaseId]);

        // Step 7: Insert updated purchase items
        const itemQuery = `
            INSERT INTO purchase_items (
                purchase_id,
                product_id,
                quantity,
                unit_cost,
                subtotal
            )
            VALUES ($1, $2, $3, $4, $5)
        `;

        for (const item of items) {

            const itemSubtotal = item.quantity * item.unit_cost;

            const itemValues = [
                purchaseId,
                item.product_id,
                item.quantity,
                item.unit_cost,
                itemSubtotal
            ];

            await client.query(itemQuery, itemValues);
        }

        // Step 8: Commit transaction
        await client.query('COMMIT');
        transactionStatus = false;

        return {
            purchase_id: purchaseId,
            subtotal,
            discount,
            tax_amount,
            total_amount,
            message: "Purchase updated successfully"
        };

    } catch (error) {

        if (transactionStatus) {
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
    getAllPurchases,
    getPurchaseById,
    createPurchase,
    receivePurchase,
    cancelPurchase,
    updatePurchase
};

