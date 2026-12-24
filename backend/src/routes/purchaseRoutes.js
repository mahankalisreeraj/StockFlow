
const express = require('express');
const router = express.Router();

const purchaseController = require('../controllers/purchaseController');
const { authenticateUser } = require('../middleware/authMiddleware');

router.use(authenticateUser);

router.get('/', purchaseController.getAllPurchases);
router.get('/:id', purchaseController.getPurchaseById);
router.post('/', purchaseController.createPurchase);
router.patch('/:id/receive', purchaseController.receivePurchase);
router.patch('/:id/cancel', purchaseController.cancelPurchase);
router.put('/:id', purchaseController.updatePurchase);

module.exports = router;
