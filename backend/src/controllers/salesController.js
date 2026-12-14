const salesModel = require('../models/salesModel');

const getAllSales = async(req, res) => {
    
    try{

        const {
            search,
            customerId,
            status,
            paymentStatus,
            sortBy,
            order,
            page = 1,
            limit = 10
        } = req.query;

        if (
            !Number.isInteger(Number(page)) ||
            !Number.isInteger(Number(limit)) ||
            Number(page) < 1 ||
            Number(limit) < 1 ||
            Number(limit) > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid page or limit"
            });
        }

        if (
            customerId &&
            (!Number.isInteger(Number(customerId)) || Number(customerId) < 1)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid customer ID"
            });
        }

        const sales = await salesModel.getAllSales(
            search,
            customerId,
            status,
            paymentStatus,
            sortBy,
            order,
            Number(page),
            Number(limit)
        );

        return res.status(200).json({
            success: true,
            message: 'Data retrieved successfully',
            data: sales
        });

    } catch (error) {

        console.log('Error while retrieving sales data:',error.message);

        return res.status(500).json({
            success: false,
            message: 'Error occurred while retrieving sales data'
        });

    }

}

const getSaleById = async (req,res) => {

    try{
        
        const { id } = req.params;

        if (!Number.isInteger(Number(id)) || Number(id) < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid sale ID"
            });
        }

        const sales = await salesModel.getSaleById( Number(id) );

        if (!sales) {
            return res.status(404).json({
                success: false,
                message: "Sale not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Sale retrieved successfully',
            data: sales
        });

    } catch (error) {

        console.log('Error retreiving sale:',error.message);

        return res.status(500).json({
            success: false,
            message: 'An error occurred while retrieving the sale'
        });
    }
}


const createSale = async (req, res) => {
    try {
        const {
            customer_id,
            sale_date,
            discount,
            tax_amount,
            payment_terms,
            reference_number,
            notes,
            items
        } = req.body;

        const created_by = 1;

        const saleData = {
            customer_id,
            sale_date,
            discount,
            tax_amount,
            payment_terms,
            reference_number,
            notes,
            items,
            created_by
        };

        const result = await salesModel.createSale(saleData);

        return res.status(201).json({
            success: true,
            message: 'Sale created successfully',
            data: result
        });

    } catch (error) {
        console.log("Error occurred while creating sale:", error.message);

        return res.status(500).json({
            success: false,
            message: 'An error occurred while creating new sale'
        });
    }
};


const completeSale = async (req, res) => {

    try {

        const { id } = req.params;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid sale ID'
            });
        }

        const userId = 1; // temporary user allocation for testing

        const result = await salesModel.completeSale(Number(id), userId);

        return res.status(200).json({
            success: true,
            message: 'Sale completed successfully',
            data: result
        });

    } catch (error) {

        console.log('An error occurred while completing sale:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Error occurred while completing sale'
        });
    }
};

const cancelSale = async (req,res) => {
    try {

        const { id } = req.params;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid sale ID'
            });
        }

        const sale = await salesModel.cancelSale(Number(id));

        return res.status(200).json({
            success: true,
            message: 'Sale cancelled successsfully',
            data: sale 
        });

    } catch (error) {

        console.log('Error occurred while cancelling sale:',error.message);

        return res.status(500).json({
            success: false,
            message: 'Sale cancellation unsuccessful'
        });
    }
}

const updateSale = async (req, res) => {

    try {

        const { id } = req.params;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid sale ID'
            });
        }

        const {
            customerId,
            saleDate,
            discount = 0,
            taxAmount = 0,
            paymentTerms,
            referenceNumber,
            notes,
            items
        } = req.body;

        const sale = await salesModel.updateSale(
            id,
            customerId,
            saleDate,
            discount,
            taxAmount,
            paymentTerms,
            referenceNumber,
            notes,
            items
        );

        return res.status(200).json({
            success: true,
            message: 'Sale updated successfully',
            data: sale
        });

    } catch (error) {

        console.log('Sale updation failed:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Sale updation failed'
        });
    }
};

module.exports = {
    getAllSales,
    getSaleById,
    createSale,
    completeSale,
    cancelSale,
    updateSale
}