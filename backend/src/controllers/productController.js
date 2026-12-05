
const productModel = require('../models/productModel');

const getAllProducts = async (req, res) => {
    try {
        // Extract query parameters
        const {
            search,
            category,
            status,
            stockStatus,
            sortBy,
            order,
            page,
            limit
        } = req.query;

        // Call model
        const products = await productModel.getAllProducts(
            search,
            category,
            status,
            stockStatus,
            sortBy,
            order,
            page,
            limit
        );

        // Send response
        res.status(200).json({
            success: true,
            data: products
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const getProductById = async (req, res) => {
    try {
        // 1. Extract product ID
        const { id } = req.params;

        // 2. Call model
        const product = await productModel.getProductById(id);

        // 3. Check whether product exists
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // 4. Send response
        res.status(200).json({
            success: true,
            data: product
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const createProduct = async (req, res) => {
    try {
        // 1. Extract product details
        const productData = req.body;

        // 2. Call model
        const newProduct = await productModel.createProduct(productData);

        // 3. Send response
        res.status(201).json({
            success: true,
            message: 'Product created successfully',
            data: newProduct
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const updateProduct = async (req, res) => {
    try {
        // 1. Extract product ID
        const { id } = req.params;

        // 2. Extract updated product details
        const productData = req.body;

        // 3. Call model
        const updatedProduct = await productModel.updateProduct(id, productData);

        // 4. Check whether product exists
        if (!updatedProduct) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // 5. Send response
        res.status(200).json({
            success: true,
            message: 'Product updated successfully',
            data: updatedProduct
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const deleteProduct = async (req, res) => {
    try {
        // 1. Extract product ID
        const { id } = req.params;

        // 2. Call model
        const deletedProduct = await productModel.deleteProduct(id);

        // 3. Check whether product exists
        if (!deletedProduct) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // 4. Send response
        res.status(200).json({
            success: true,
            message: 'Product deleted successfully',
            data: deletedProduct
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct
}
