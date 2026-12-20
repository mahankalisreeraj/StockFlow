
const pool = require('../config/db');

// Get business settings
const getBusinessSettings = async () => {

    const query = `
        SELECT *
        FROM business_settings
        WHERE setting_id = 1;
    `;

    const queryResult = await pool.query(query);

    return queryResult.rows[0];
};


// Update business settings
const updateBusinessSettings = async (settings) => {

    const {
        businessName,
        email,
        phoneNo,
        address,
        currency,
        dateFormat,
        defaultReorderLevel,
        lowStockNotification,
        invoicePrefix,
        defaultTaxPercentage,
        defaultUnit,
        paymentTerms,
        gstNumber,
        logoUrl,
        timeZone
    } = settings;

    const query = `
        UPDATE business_settings
        SET
            business_name = $1,
            email = $2,
            phone_no = $3,
            address = $4,
            currency = $5,
            date_format = $6,
            default_reorder_level = $7,
            low_stock_notification = $8,
            invoice_prefix = $9,
            default_tax_percentage = $10,
            default_unit = $11,
            payment_terms = $12,
            gst_number = $13,
            logo_url = $14,
            time_zone = $15,
            updated_at = CURRENT_TIMESTAMP
        WHERE setting_id = 1
        RETURNING *;
    `;

    const values = [
        businessName,
        email,
        phoneNo,
        address,
        currency,
        dateFormat,
        defaultReorderLevel,
        lowStockNotification,
        invoicePrefix,
        defaultTaxPercentage,
        defaultUnit,
        paymentTerms,
        gstNumber,
        logoUrl,
        timeZone
    ];

    const queryResult = await pool.query(query, values);

    return queryResult.rows[0];
};


module.exports = {
    getBusinessSettings,
    updateBusinessSettings
};
