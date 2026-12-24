
const express = require('express');
const router = express.Router();

const customerController = require('../controllers/customerController');
const { authenticateUser, authorizeRole } = require('../middleware/authMiddleware');

router.use(authenticateUser, authorizeRole('admin'));

router.get('/', customerController.getAllCustomers);
router.get('/:id', customerController.getCustomerById);
router.post('/', customerController.createCustomer);
router.put('/:id', customerController.updateCustomer);
router.patch('/:id/deactivate', customerController.deactivateCustomer);

module.exports = router;
