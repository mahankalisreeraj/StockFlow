const purchaseModel = require("../models/purchaseModel");

const getAllPurchases = async (req, res) => {

    try{
        const {
        search,
        supplierId,
        purchaseStatus,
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

        const purchases = await purchaseModel.getAllPurchases(
        search,
        supplierId,
        purchaseStatus,
        paymentStatus,
        sortBy,
        order,
        Number(page),
        Number(limit)
        );

        return res.status(200).json({
            success: true,
            message: purchases.length === 0
                ? "No purchases found"
                : "Purchases retrieved successfully",
            data: purchases
        });

    } catch (error) {
        console.error("Error retrieving purchases:", error.message);

        return res.status(500).json({
            success: false,
            message: "An error occurred while retrieving purchases"
        });
    }
}

const getPurchaseById = async (req,res) => {

    try{

        const { id } = req.params;

        const purchase = await purchaseModel.getPurchaseById(id);

        if (!purchase) {
            return res.status(404).json({
                success: false,
                message: "Purchase not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Purchase retrieved successfully",
            data: purchase
        });

    } catch (error) {
        console.error("Error retrieving purchase:", error.message);

        return res.status(500).json({
            success: false,
            message: "An error occurred while retrieving the purchase"
        });
    }
}


const createPurchase = async (req, res) => {

    try {
        const {
            supplier_id,
            purchase_date,
            discount,
            tax_amount,
            payment_terms,
            reference_number,
            notes,
            items
        } = req.body;

        const purchase = await purchaseModel.createPurchase({
            supplier_id,
            purchase_date,
            discount,
            tax_amount,
            payment_terms,
            reference_number,
            notes,
            items
        });

        if (!purchase) {
            return res.status(400).json({
                success: false,
                message: "Failed to create purchase"
            });
        }

        return res.status(201).json({
            success: true,
            message: "Purchase created successfully",
            data: purchase
        });

    } catch (error) {
        console.error("Error creating purchase:", error.message);

        return res.status(500).json({
            success: false,
            message: "An error occurred while creating the purchase"
        });
    }
};

const receivePurchase = async (req,res) => {

    try{
        
        const { id } = req.params;

        const userId  = 1; //temporary user allocation

        const result = await purchaseModel.receivePurchase(id, userId);

        return res.status(200).json({
            success: true,
            message: "Purchase recieved successfully",
            data : result
        });

    } catch (error) {

        console.log("Error recieving message : ",error.message);

        return res.status(500).json({
            success: false,
            message: "An error occurred while recieving the purchase"
        });
    }
}

const cancelPurchase = async (req,res) => {
    
    try{

        const { id } = req.params;

        const purchase = await purchaseModel.cancelPurchase(id);

        return res.status(200).json({
            success: true,
            message: " Cancellation is successful",
            data: purchase
        })

    } catch (error) {
        console.log("Cancellation Unsuccessful : ",error.message);

        return res.status(500).json({
            success: false,
            message:"Cancellation Unsuccessful"
        });
    }

}


const updatePurchase = async (req, res) => {

    try {

        const { id } = req.params;

        const {
            supplier_id,
            purchase_date,
            discount,
            tax_amount,
            payment_terms,
            reference_number,
            notes,
            items
        } = req.body;

        const purchase = await purchaseModel.updatePurchase(
            supplier_id,
            purchase_date,
            discount,
            tax_amount,
            payment_terms,
            reference_number,
            notes,
            items,
            id
        );

        return res.status(200).json({
            success: true,
            message: "Purchase updated successfully",
            data: purchase
        });

    } catch (error) {

        console.log("Error updating purchase:", error.message);

        return res.status(500).json({
            success: false,
            message: "An error occurred while updating the purchase"
        });

    }
};


module.exports = {
    getAllPurchases,
    getPurchaseById,
    createPurchase,
    receivePurchase,
    cancelPurchase,
    updatePurchase
}