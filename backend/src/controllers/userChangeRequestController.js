
const userChangeRequestModel = require('../models/userChangeRequestModel');
const userModel = require('../models/userModel');

// Allowed profile fields
const allowedRequestTypes = ['full_name', 'email', 'phone_no'];


// Create a change request (User)
const createChangeRequest = async (req, res) => {

    try {

        const userId = req.user.userId;

        const {
            requestType,
            requestedValue,
            reason
        } = req.body;

        // Validate request type
        if (!allowedRequestTypes.includes(requestType)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid request type. Allowed fields: full_name, email, phone_no'
            });
        }

        // Validate requested value
        if (
            typeof requestedValue !== 'string' ||
            !requestedValue.trim() ||
            requestedValue.trim().length > 255
        ) {
            return res.status(400).json({
                success: false,
                message: 'Requested value is required and must not exceed 255 characters'
            });
        }

        // Validate reason
        if (
            typeof reason !== 'string' ||
            !reason.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: 'Reason is required'
            });
        }

        // Get current user details
        const user = await userModel.getUserById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Get current value from database
        const currentValue = user[requestType];

        // Check whether requested value is different
        if (
            String(currentValue || '').trim().toLowerCase() ===
            requestedValue.trim().toLowerCase()
        ) {
            return res.status(400).json({
                success: false,
                message: 'Requested value is the same as the current value'
            });
        }

        // Create change request
        const result = await userChangeRequestModel.createChangeRequest(
            userId,
            requestType,
            currentValue,
            requestedValue.trim(),
            reason.trim()
        );

        return res.status(201).json({
            success: true,
            message: 'Change request submitted successfully',
            data: result
        });

    } catch (error) {

        console.log('Error while creating change request:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to create change request'
        });
    }
};


// Get my change requests (User)
const getMyChangeRequests = async (req, res) => {

    try {

        const userId = req.user.userId;

        const result = await userChangeRequestModel.getMyChangeRequests(userId);

        return res.status(200).json({
            success: true,
            message: 'Your change requests retrieved successfully',
            data: result
        });

    } catch (error) {

        console.log('Error while retrieving user change requests:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve your change requests'
        });
    }
};


// Get all change requests (Admin)
const getAllChangeRequests = async (req, res) => {

    try {

        const result = await userChangeRequestModel.getAllChangeRequests();

        return res.status(200).json({
            success: true,
            message: 'All change requests retrieved successfully',
            data: result
        });

    } catch (error) {

        console.log('Error while retrieving all change requests:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve change requests'
        });
    }
};


// Review a change request (Admin)
const reviewChangeRequest = async (req, res) => {

    try {

        const { id } = req.params;

        const { decision, adminRemarks } = req.body;

        const reviewedBy = req.user.userId;

        // Validate request ID
        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid request ID'
            });
        }

        // Validate decision
        if (!['approved', 'rejected'].includes(decision)) {
            return res.status(400).json({
                success: false,
                message: 'Decision must be approved or rejected'
            });
        }

        // Validate admin remarks
        if (
            adminRemarks !== undefined &&
            adminRemarks !== null &&
            typeof adminRemarks !== 'string'
        ) {
            return res.status(400).json({
                success: false,
                message: 'Admin remarks must be a string'
            });
        }

        const result = await userChangeRequestModel.reviewChangeRequest(
            Number(id),
            reviewedBy,
            decision,
            adminRemarks ? adminRemarks.trim() : null
        );

        if (result.outcome === 'not_found') {
            return res.status(404).json({
                success: false,
                message: 'Change request not found'
            });
        }

        if (result.outcome === 'already_reviewed') {
            return res.status(400).json({
                success: false,
                message: 'This change request has already been reviewed'
            });
        }

        return res.status(200).json({
            success: true,
            message: `Change request ${decision} successfully`,
            data: result.data
        });

    } catch (error) {

        console.log('Error while reviewing change request:', error.message);

        if (error.code === '23505') {
            return res.status(409).json({
                success: false,
                message: 'The requested value already exists'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Failed to review change request'
        });
    }
};


module.exports = {
    createChangeRequest,
    getMyChangeRequests,
    getAllChangeRequests,
    reviewChangeRequest
};
