import { Category } from '../models/Category.js';
import { Transaction } from '../models/Transaction.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export const listCategories = async (req, res, next) => {
  try {
    const { type, isActive } = req.query;
    const filter = {};
    if (type) filter.type = type;
    if (isActive !== undefined) filter.isActive = isActive === 'true';

    const categories = await Category.find(filter).sort({ type: 1, name: 1 });
    return ApiResponse.success(res, {
      message: 'Categories retrieved successfully',
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

export const createCategory = async (req, res, next) => {
  try {
    const { name, type, description } = req.body;

    const existing = await Category.findOne({ name, type });
    if (existing) {
      throw ApiError.conflict(`Category "${name}" for type "${type}" already exists`);
    }

    const category = await Category.create({
      name,
      type,
      description: description || '',
    });

    return ApiResponse.created(res, {
      message: 'Category created successfully',
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

export const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, isActive } = req.body;

    const category = await Category.findById(id);
    if (!category) {
      throw ApiError.notFound('Category not found');
    }

    if (name) category.name = name;
    if (description !== undefined) category.description = description;
    if (typeof isActive === 'boolean') category.isActive = isActive;

    await category.save();

    return ApiResponse.success(res, {
      message: 'Category updated successfully',
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

export const deactivateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const category = await Category.findById(id);
    if (!category) {
      throw ApiError.notFound('Category not found');
    }

    category.isActive = false;
    await category.save();

    return ApiResponse.success(res, {
      message: 'Category deactivated successfully',
      data: category,
    });
  } catch (error) {
    next(error);
  }
};
