
const express = require('express');
const router = express.Router();

const categoryController = require('../controllers/categoryController');

// GET all categories
router.get('/', categoryController.getAllCategories);
// POST - Create a new category
router.post('/', categoryController.createCategory);
// PUT - Update an existing category
router.put('/:id', categoryController.updateCategory);
// DELETE - Deactivate a category
router.delete('/:id', categoryController.deactivateCategory);

module.exports = router;
