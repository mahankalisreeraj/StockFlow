
const express = require('express');
const router = express.Router();

const categoryController = require('../controllers/categoryController');
const { authenticateUser, authorizeRole } = require('../middleware/authMiddleware');

router.use(authenticateUser);

// View categories - Admin and User
router.get('/', categoryController.getAllCategories);

// Manage categories - Admin only
router.post('/', authorizeRole('admin'), categoryController.createCategory);
router.put('/:id', authorizeRole('admin'), categoryController.updateCategory);
router.delete('/:id', authorizeRole('admin'), categoryController.deactivateCategory);

module.exports = router;
