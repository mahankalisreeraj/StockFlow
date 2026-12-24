
const express = require('express');
const router = express.Router();

const stockController = require('../controllers/stockController');
const { authenticateUser } = require('../middleware/authMiddleware');

router.use(authenticateUser);

router.get('/', stockController.getAllStock);
router.get('/:id', stockController.getStockByProductId);
router.get('/:id/movements', stockController.getStockMovementByProductId);
router.post('/adjustments', stockController.manualAdjustment);

module.exports = router;
