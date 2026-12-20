
const pool = require('../config/db');

// Create a user change request
const createChangeRequest = async (userId, requestType, currentValue, requestedValue, reason) => {

    const query = `
        INSERT INTO user_change_requests (
            user_id,
            request_type,
            current_value,
            requested_value,
            reason,
            status
        )
        VALUES ($1, $2, $3, $4, $5, 'pending')
        RETURNING *;
    `;

    const values = [
        userId,
        requestType,
        currentValue,
        requestedValue,
        reason
    ];

    const queryResult = await pool.query(query, values);

    return queryResult.rows[0];
};


// Get change requests submitted by a particular user
const getMyChangeRequests = async (userId) => {

    const query = `
        SELECT *
        FROM user_change_requests
        WHERE user_id = $1
        ORDER BY request_id DESC;
    `;

    const queryResult = await pool.query(query, [userId]);

    return queryResult.rows;
};


// Get all user change requests (Admin only)
const getAllChangeRequests = async () => {

    const query = `
        SELECT
            ucr.*,
            u.full_name,
            u.email
        FROM user_change_requests ucr
        JOIN users u ON ucr.user_id = u.user_id
        ORDER BY ucr.request_id DESC;
    `;

    const queryResult = await pool.query(query);

    return queryResult.rows;
};


 // Review a user change request (Admin only)
const reviewChangeRequest = async (requestId, reviewedBy, decision, adminRemarks) => {

    const client = await pool.connect();

    try {

        await client.query('BEGIN');

        // Get the request and lock the row
        const requestResult = await client.query(
            `SELECT *
             FROM user_change_requests
             WHERE request_id = $1
             FOR UPDATE`,
            [requestId]
        );

        if (requestResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return { outcome: 'not_found' };
        }

        const request = requestResult.rows[0];

        // Only pending requests can be reviewed
        if (request.status !== 'pending') {
            await client.query('ROLLBACK');
            return { outcome: 'already_reviewed' };
        }

        // Update user profile only when approved
        if (decision === 'approved') {

            const allowedFields = {
                full_name: 'full_name',
                email: 'email',
                phone_no: 'phone_no'
            };

            const column = allowedFields[request.request_type];

            if (!column) {
                throw new Error('Invalid request type');
            }

            await client.query(
                `UPDATE users
                 SET ${column} = $1
                 WHERE user_id = $2`,
                [request.requested_value, request.user_id]
            );
        }

        // Update request review details
        const updateQuery = `
            UPDATE user_change_requests
            SET
                status = $1,
                reviewed_by = $2,
                reviewed_at = CURRENT_TIMESTAMP,
                admin_remarks = $3
            WHERE request_id = $4
            RETURNING *;
        `;

        const values = [
            decision,
            reviewedBy,
            adminRemarks,
            requestId
        ];

        const updateResult = await client.query(updateQuery, values);

        await client.query('COMMIT');

        return {
            outcome: 'success',
            data: updateResult.rows[0]
        };

    } catch (error) {

        await client.query('ROLLBACK');
        throw error;

    } finally {
        client.release();
    }
};



module.exports = {
    createChangeRequest,
    getAllChangeRequests,
    getMyChangeRequests,
    reviewChangeRequest
};
