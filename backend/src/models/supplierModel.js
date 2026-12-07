const pool = require('../config/db');

// Get all suppliers
const getAllSuppliers = async (
    search,
    status,
    sortBy,
    order,
    page,
    limit
) => {

    let query = `
        SELECT *
        FROM suppliers
    `;

    let values= [];
    let conditions = [];

    if (search) {
        values.push(`%${search}%`);

        conditions.push(`
            (
                supplier_name ILIKE $${values.length}
                OR email ILIKE $${values.length}
                OR phone_no ILIKE $${values.length}
                OR contact_person ILIKE $${values.length}
            )
        `);
    }

    if (status === 'active') {
        conditions.push(`is_active = true`);
    }   else if (status === 'inactive') {
        conditions.push(`is_active = false`);
    }

    if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(" AND ");
    }

    const allowedSortColumns = ['supplier_name', 'created_at'];

    const sortColumn = allowedSortColumns.includes(sortBy) ? sortBy : 'supplier_id';

    const sortOrder = order === 'desc' ? 'DESC' : 'ASC';

    query += ` ORDER BY ${sortColumn} ${sortOrder}`;

    const offset = (page - 1) * limit;

    values.push(limit, offset);

    query += `
        LIMIT $${values.length - 1}
        OFFSET $${values.length}
    `;

    const result = await pool.query(query, values);

    return result.rows;
};

// Get supplier by ID
const getSupplierById = async (id) => {
    
    let query = `
        SELECT *
        FROM suppliers
        WHERE supplier_id = $1
    `;

    const result = await pool.query(query, [id]);

    return result.rows[0];
};

const createSupplier = async (
    supplier_name,
    email,
    phone_no,
    address,
    contact_person
) => {

    let query = `
        INSERT INTO suppliers (supplier_name, email, phone_no, address, contact_person)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *
    `;

    const result = await pool.query(query, [supplier_name, email, phone_no, address, contact_person]);

    return result.rows[0];
};

const updateSupplier = async (
    supplier_id,
    supplier_name,
    email,
    phone_no,
    address,
    contact_person
) => {

    let query = `
        UPDATE suppliers
        SET supplier_name = $1,
            email = $2,
            phone_no = $3,
            address = $4,
            contact_person = $5
        WHERE supplier_id = $6
        RETURNING *
    `;

    const result = await pool.query(query, [supplier_name, email, phone_no, address, contact_person, supplier_id]);

    return result.rows[0];
};

const deactivateSupplier = async (supplier_id) => {

    let query = ` 
        UPDATE suppliers
        SET is_active = false
        WHERE supplier_id = $1
        RETURNING *
    `;

    const result = await pool.query(query, [supplier_id]);

    return result.rows[0];
};

module.exports = {
    getAllSuppliers,
    getSupplierById,
    createSupplier,
    updateSupplier,
    deactivateSupplier
}