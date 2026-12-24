
const express = require('express');
const router = express.Router();

const supplierController = require('../controllers/supplierController');
const { authenticateUser, authorizeRole } = require('../middleware/authMiddleware');

router.use(authenticateUser, authorizeRole('admin'));

router.get('/', supplierController.getAllSuppliers);
router.get('/:id', supplierController.getSupplierById);
router.post('/', supplierController.createSupplier);
router.put('/:id', supplierController.updateSupplier);
router.patch('/:id/deactivate', supplierController.deactivateSupplier);

module.exports = router;
