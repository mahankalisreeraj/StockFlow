const businessSettingsModel = require('../models/businessSettingsModel');

// Get business settings
const getBusinessSettings = async (req, res) => {

    try {

        const result = await businessSettingsModel.getBusinessSettings();

        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'Business settings not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Business settings retrieved successfully',
            data: result
        });

    } catch (error) {

        console.log('Error while retrieving business settings:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve business settings'
        });
    }
};


const updateBusinessSettings = async (req, res) => {

    try {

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
        } = req.body;

        // Check required fields
        if (
            !businessName ||
            !businessName.trim() ||
            !currency ||
            !dateFormat
        ) {
            return res.status(400).json({
                success: false,
                message: 'Business name, currency and date format are required'
            });
        }

        // Validate reorder level
        if (
            defaultReorderLevel !== null &&
            (!Number.isInteger(defaultReorderLevel) || defaultReorderLevel < 0)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Default reorder level must be a non-negative integer'
            });
        }

        // Validate low stock notification
        if (
            lowStockNotification !== null &&
            typeof lowStockNotification !== 'boolean'
        ) {
            return res.status(400).json({
                success: false,
                message: 'Low stock notification must be true or false'
            });
        }

        // Validate tax percentage
        if (
            defaultTaxPercentage !== null &&
            (
                typeof defaultTaxPercentage !== 'number' ||
                defaultTaxPercentage < 0 ||
                defaultTaxPercentage > 100
            )
        ) {
            return res.status(400).json({
                success: false,
                message: 'Tax percentage must be between 0 and 100'
            });
        }

        // Update business settings
        const result = await businessSettingsModel.updateBusinessSettings({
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
        });

        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'Business settings not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Business settings updated successfully',
            data: result
        });

    } catch (error) {

        console.log('Error while updating business settings:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to update business settings'
        });
    }
};


module.exports = {
    getBusinessSettings,
    updateBusinessSettings
};