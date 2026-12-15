const stockModel = require('../models/stockModel');

const getAllStock = async (req, res) => {
    try {

        const {
            search,
            stockStatus,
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

        const allowedStockStatuses = [
            'low_stock',
            'in_stock',
            'out_of_stock'
        ];

        if (stockStatus && !allowedStockStatuses.includes(stockStatus)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid stock status'
            });
        }

        const result = await stockModel.getAllStock(
            search,
            stockStatus,
            sortBy,
            order,
            Number(page),
            Number(limit)
        );

        return res.status(200).json({
            success: true,
            message: 'Stock details retrieved successfully',
            data: result
        });
    } catch (error) {

        console.log('Error while retrieving stock details:',error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve stock details'
        });

    }
};

const getStockByProductId = async (req, res) => {
    try {

        const { id } = req.params;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID'
            });
        }

        const stock = await stockModel.getStockByProductId(id);

        if (!stock) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Stock retrieved successfully',
            data: stock
        });

    } catch (error) {

        console.log('Error while fetching stock:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch stock info'
        });

    }
};

const getStockMovementByProductId = async (req, res) => {

    try{

        const { id } = req.params;

         if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID'
            });
        }

        const stock = await stockModel.getStockMovementByProductId(id);

        if (stock.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'No stock movements found for this product'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Stock movement for product Id is retrieved successfully',
            data: stock
        });

    } catch (error) {

        console.log('Error while retrieving stock movement history:',error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve stock movement history'
        });

    }

}

const manualAdjustment = async (req, res) => {

    try {

        const {
            productId,
            adjustmentType,
            quantity,
            reason,
            notes,
        } = req.body;

        if (!Number.isInteger(Number(productId)) || Number(productId) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID'
            });
        }

        if (!Number.isInteger(Number(quantity)) || Number(quantity) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid quantity'
            });
        }

        if (!['increase', 'decrease'].includes(adjustmentType)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid adjustment type'
            });
        }

        if (!reason || !reason.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Adjustment reason is required'
            });
        }

        const userId = 1; // temporary allocation for testing

        const result = await stockModel.manualAdjustment(
            Number(productId),
            adjustmentType,
            Number(quantity),
            reason,
            notes,
            userId
        );

        return res.status(200).json({
            success: true,
            message: 'Stock Updated successfully',
            data: result 
        });

    } catch (error) {

        console.log('Error while updating stock manually:',error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to manually update stock'
        });
    }
};

module.exports = {
    getAllStock,
    getStockByProductId,
    getStockMovementByProductId,
    manualAdjustment
}