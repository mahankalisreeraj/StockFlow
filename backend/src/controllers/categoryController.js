const categoryModel = require("../models/categoryModel");

// Get all categories
const getAllCategories = async (req, res) => {
  try {
    const { search, status, sortBy, order, page, limit } = req.query;

    const result = await categoryModel.getAllCategories(
      search,
      status,
      sortBy,
      order,
      page,
      limit,
    );

    const pageNumber = Math.max(parseInt(page) || 1, 1);
    const pageSize = Math.min(Math.max(parseInt(limit) || 10, 1), 100);

    const totalPages = Math.ceil(result.totalRecords / pageSize);

    res.status(200).json({
      success: true,
      data: result.categories,
      pagination: {
        totalRecords: result.totalRecords,
        currentPage: pageNumber,
        limit: pageSize,
        totalPages: totalPages,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching categories",
    });
  }
};

// Create a new category
const createCategory = async (req, res) => {
  try {
    const { category_name, description } = req.body;

    // Validate category name
    if (!category_name || !category_name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Category name is required",
      });
    }

    const category = await categoryModel.createCategory(
      category_name.trim(),
      description || null,
    );

    res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: category,
    });
  } catch (error) {
    console.error("Error creating category:", error.message);

    // Handle duplicate category name
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Category already exists",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to create category",
    });
  }
};

// Update an existing category
const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { category_name, description } = req.body;

    // Validate category name
    if (!category_name || !category_name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Category name is required",
      });
    }

    const category = await categoryModel.updateCategory(
      id,
      category_name.trim(),
      description || null,
    );

    // Check whether category exists
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Category updated successfully",
      data: category,
    });
  } catch (error) {
    console.error("Error updating category:", error.message);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Category name already exists",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to update category",
    });
  }
};

// Deactivate an existing category
const deactivateCategory = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate category ID
    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID",
      });
    }

    const category = await categoryModel.deactivateCategory(id);

    // Check whether category exists
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Category deactivated successfully",
      data: category,
    });
  } catch (error) {
    console.error("Error deactivating category:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to deactivate category",
    });
  }
};

module.exports = {
  getAllCategories,
  createCategory,
  updateCategory,
  deactivateCategory,
};
