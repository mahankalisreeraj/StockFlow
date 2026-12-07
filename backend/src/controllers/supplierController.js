const supplierModel = require('../models/supplierModel');

//get all suppliers
const getAllSuppliers = async (req, res) => {

    try {
        const {
            search,
            sortBy,
            order,
            status,
            page = 1,
            limit = 10
        } = req.query;

        const suppliers = await supplierModel.getAllSuppliers(
            search,
            status,
            sortBy,
            order,
            Number(page),
            Number(limit)
        );

        res.status(200).json({
            success: true,
            data: suppliers
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: 'Failed to fetch suppliers'
        });
    }
};

//get supplier by id 
const getSupplierById = async (req, res) => {
    try {
        const { id } = req.params;

        const supplier = await supplierModel.getSupplierById(id);

        if (!supplier) {
            return res.status(404).json({
                success: false,
                message: 'Supplier not found'
            });
        }

        res.status(200).json({
            success: true,
            data: supplier
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: 'Failed to fetch supplier'
        });
    }
};

//create supplier
const createSupplier = async (req,res) => {
    try {
        const { supplier_name, email, phone_no, address, contact_person } = req.body;

        if (!supplier_name || !supplier_name.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Supplier name is required'
            });
        }

        const newSupplier = await supplierModel.createSupplier(
            supplier_name.trim(),
            email ||null,
            phone_no || null,
            address || null,
            contact_person || null
        );

        res.status(201).json({
            success: true,
            message: 'Supplier created successfully',
            data: newSupplier
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: 'Failed to create supplier'
        });
    }
};

// update supplier
const updateSupplier = async (req,res) => {
    try {

        const { id } = req.params;

        const { supplier_name, email, phone_no, address, contact_person } = req.body;

        if (!supplier_name || !supplier_name.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Supplier name is required'
            });
        }

        const updatedSupplier = await supplierModel.updateSupplier(
            id,
            supplier_name.trim(),
            email || null,
            phone_no || null,
            address || null,
            contact_person || null
        );

        if (!updatedSupplier) {
            return res.status(404).json({
                success: false,
                message: 'Supplier not found'
            });
        }
        
        res.status(200).json({
            success: true,
            message: 'Supplier updated successfully',
            data: updatedSupplier
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: 'Failed to update supplier'
        });
    }
};

//deactivate supplier
const deactivateSupplier = async (req,res) => {
    try {
        const { id } = req.params;

        const deactivatedSupplier = await supplierModel.deactivateSupplier(id);

        if (!deactivatedSupplier) {
            return  res.status(404).json({
                success: false,
                message: 'Supplier not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Supplier deactivated successfully'
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: 'Failed to deactivate supplier'
        });
    }
}

module.exports = {
    getAllSuppliers,
    getSupplierById,
    createSupplier,
    updateSupplier,
    deactivateSupplier
}