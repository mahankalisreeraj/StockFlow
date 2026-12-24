
const express = require('express');
const router = express.Router();

const salesController = require('../controllers/salesController');
const { authenticateUser } = require('../middleware/authMiddleware');

router.use(authenticateUser);

router.get('/', salesController.getAllSales);
router.get('/:id', salesController.getSaleById);
router.post('/', salesController.createSale);
router.patch('/:id/complete', salesController.completeSale);
router.patch('/:id/cancel', salesController.cancelSale);
router.put('/:id', salesController.updateSale);

module.exports = router;
