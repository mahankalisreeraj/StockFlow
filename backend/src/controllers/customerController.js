const customerModel = require('../models/customerModel');

// Get all customers
const getAllCustomers = async (req, res) => {
    try {
        const {
            search,
            status,
            sortBy,
            order,
            page = 1,
            limit = 10
        } = req.query;

        const customers = await customerModel.getAllCustomers(
            search,
            status,
            sortBy,
            order,
            Number(page),
            Number(limit)
        );

        res.status(200).json({
            success: true,
            data: customers
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: 'Failed to fetch customers'
        });
    }
};

// Get customer by ID
const getCustomerById = async (req, res) => {
    try {
        const { id } = req.params;

        const customer = await customerModel.getCustomerById(id);

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: 'Customer not found'
            });
        }

        res.status(200).json({
            success: true,
            data: customer
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: 'Failed to fetch customer'
        });
    }
};

// Create customer
const createCustomer = async (req, res) => {
    try {
        const {
            customer_name,
            email,
            phone_no,
            address
        } = req.body;

        // Input validation
        if (!customer_name || !customer_name.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Customer name is required'
            });
        }

        const customer = await customerModel.createCustomer(
            customer_name.trim(),
            email || null,
            phone_no || null,
            address || null
        );

        res.status(201).json({
            success: true,
            message: 'Customer created successfully',
            data: customer
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: 'Failed to create customer'
        });
    }
};


const updateCustomer = async (req, res) => {
    try {

        const { id } = req.params;

        const {
            customer_name,
            email,
            phone_no,
            address
        } = req.body;

        // Input validation
        if (!customer_name || !customer_name.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Customer name is required'
            });
        }

        const customer = await customerModel.updateCustomer(
            id,
            customer_name.trim(),
            email || null,
            phone_no || null,
            address || null
        );

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: 'Customer not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Customer updated successfully',
            data: customer
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: 'Failed to update customer'
        });
    }
};

const deactivateCustomer = async (req, res) => {
    try {
        const { id } = req.params; 
        
        const deactivatedCustomer = await customerModel.deactivateCustomer(id);

        if (!deactivatedCustomer) {
            return res.status(404).json({
                success: false,
                message: 'Customer not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Customer deactivated successfully',
            data: deactivatedCustomer
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: 'Failed to deactivate customer'
        });
    }
};

module.exports = {
    getAllCustomers,
    getCustomerById,
    createCustomer,
    updateCustomer,
    deactivateCustomer
};