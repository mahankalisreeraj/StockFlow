
const productModel = require('../models/productModel');

const getAllProducts = async (req, res) => {
    try {
        const {
            search,
            category,
            status,
            stockStatus,
            sortBy,
            order,
            page = 1,
            limit = 10
        } = req.query;

        if (!Number.isInteger(Number(page)) || Number(page) < 1) {
            return res.status(400).json({
                success: false,
                message: 'Invalid page number'
            });
        }

        if (
            !Number.isInteger(Number(limit)) ||
            Number(limit) < 1 ||
            Number(limit) > 100
        ) {
            return res.status(400).json({
                success: false,
                message: 'Limit must be between 1 and 100'
            });
        }

        if (category !== undefined &&
            (!Number.isInteger(Number(category)) || Number(category) <= 0)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid category ID'
            });
        }

        if (status && !['active', 'inactive'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product status'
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

        const allowedSortColumns = [
            'product_name',
            'selling_price',
            'purchase_price',
            'current_stock',
            'created_at'
        ];

        if (sortBy && !allowedSortColumns.includes(sortBy)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid sort column'
            });
        }

        if (order && !['asc', 'desc'].includes(order.toLowerCase())) {
            return res.status(400).json({
                success: false,
                message: 'Invalid sort order'
            });
        }

        const products = await productModel.getAllProducts(
            search,
            category ? Number(category) : undefined,
            status,
            stockStatus,
            sortBy,
            order,
            Number(page),
            Number(limit)
        );

        return res.status(200).json({
            success: true,
            data: products
        });

    } catch (error) {
        console.log('Error while retrieving products:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve products'
        });
    }
};

const getProductById = async (req, res) => {
    try {
        // 1. Extract product ID
        const { id } = req.params;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID'
            });
        }

        // 2. Call model
        const product = await productModel.getProductById(Number(id));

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
        const {
            product_name,
            sku,
            category_id,
            description,
            selling_price,
            purchase_price,
            reorder_level,
            unit
        } = req.body;

        if (!product_name || typeof product_name !== 'string' || !product_name.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Product name is required'
            });
        }

        if (!sku || typeof sku !== 'string' || !sku.trim()) {
            return res.status(400).json({
                success: false,
                message: 'SKU is required'
            });
        }

        if (!Number.isInteger(Number(category_id)) || Number(category_id) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid category ID'
            });
        }

        if (
            selling_price === undefined ||
            selling_price === null ||
            selling_price === '' ||
            !Number.isFinite(Number(selling_price)) ||
            Number(selling_price) < 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid selling price'
            });
        }

        if (
            purchase_price === undefined ||
            purchase_price === null ||
            purchase_price === '' ||
            !Number.isFinite(Number(purchase_price)) ||
            Number(purchase_price) < 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid purchase price'
            });
        }

        if (
            !Number.isInteger(Number(reorder_level)) ||
            Number(reorder_level) < 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid reorder level'
            });
        }

        if (!unit || typeof unit !== 'string' || !unit.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Unit is required'
            });
        }

        if (
            description !== undefined &&
            description !== null &&
            typeof description !== 'string'
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid description'
            });
        }

        const categoryExists = await productModel.checkCategoryExists(
            Number(category_id)
        );

        if (!categoryExists) {
            return res.status(400).json({
                success: false,
                message: 'Category does not exist or is inactive'
            });
        }

        const skuExists = await productModel.checkSkuExists(sku.trim());

        if (skuExists) {
            return res.status(409).json({
                success: false,
                message: 'SKU already exists'
            });
        }

        const productData = {
            product_name: product_name.trim(),
            sku: sku.trim(),
            category_id: Number(category_id),
            description,
            selling_price: Number(selling_price),
            purchase_price: Number(purchase_price),
            reorder_level: Number(reorder_level),
            unit: unit.trim()
        };

        const newProduct = await productModel.createProduct(productData);

        return res.status(201).json({
            success: true,
            message: 'Product created successfully',
            data: newProduct
        });

    } catch (error) {
        console.log('Error while creating product:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to create product'
        });
    }
};

const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID'
            });
        }

        const {
            product_name,
            sku,
            category_id,
            description,
            selling_price,
            purchase_price,
            reorder_level,
            unit
        } = req.body;

        if (!product_name || typeof product_name !== 'string' || !product_name.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Product name is required'
            });
        }

        if (!sku || typeof sku !== 'string' || !sku.trim()) {
            return res.status(400).json({
                success: false,
                message: 'SKU is required'
            });
        }

        if (!Number.isInteger(Number(category_id)) || Number(category_id) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid category ID'
            });
        }

        if (
            selling_price === undefined ||
            selling_price === null ||
            selling_price === '' ||
            !Number.isFinite(Number(selling_price)) ||
            Number(selling_price) < 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid selling price'
            });
        }

        if (
            purchase_price === undefined ||
            purchase_price === null ||
            purchase_price === '' ||
            !Number.isFinite(Number(purchase_price)) ||
            Number(purchase_price) < 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid purchase price'
            });
        }

        if (
            !Number.isInteger(Number(reorder_level)) ||
            Number(reorder_level) < 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid reorder level'
            });
        }

        if (!unit || typeof unit !== 'string' || !unit.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Unit is required'
            });
        }

        if (
            description !== undefined &&
            description !== null &&
            typeof description !== 'string'
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid description'
            });
        }

        const productId = Number(id);

        const productExists = await productModel.getProductById(productId);

        if (!productExists) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        const categoryExists = await productModel.checkCategoryExists(
            Number(category_id)
        );

        if (!categoryExists) {
            return res.status(400).json({
                success: false,
                message: 'Category does not exist or is inactive'
            });
        }

        const skuExists = await productModel.checkSkuExists(
            sku.trim(),
            productId
        );

        if (skuExists) {
            return res.status(409).json({
                success: false,
                message: 'SKU already exists'
            });
        }

        const productData = {
            product_name: product_name.trim(),
            sku: sku.trim(),
            category_id: Number(category_id),
            description: description ?? null,
            selling_price: Number(selling_price),
            purchase_price: Number(purchase_price),
            reorder_level: Number(reorder_level),
            unit: unit.trim()
        };

        const updatedProduct = await productModel.updateProduct(
            productId,
            productData
        );

        return res.status(200).json({
            success: true,
            message: 'Product updated successfully',
            data: updatedProduct
        });

    } catch (error) {
        console.log('Error while updating product:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to update product'
        });
    }
};

const deleteProduct = async (req, res) => {
    try {
        // 1. Extract product ID
        const { id } = req.params;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID'
            });
        }

        // 2. Call model
        const deletedProduct = await productModel.deleteProduct(Number(id));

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
