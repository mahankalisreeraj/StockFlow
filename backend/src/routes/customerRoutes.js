const express = require('express');
const router = express.Router();

const customerController = require('../controllers/customerController');

// Get all customers
router.get('/', customerController.getAllCustomers);

// Get customer by ID
router.get('/:id', customerController.getCustomerById);

// Create customer
router.post('/', customerController.createCustomer);

// Update customer
router.put('/:id', customerController.updateCustomer);

// Deactivate customer
router.patch('/:id/deactivate', customerController.deactivateCustomer);

module.exports = router;