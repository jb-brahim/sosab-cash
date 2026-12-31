import express from 'express';
import {
  listCategories,
  createCategory,
  updateCategory,
  deactivateCategory,
} from '../controllers/categoryController.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireAdmin } from '../middleware/authorize.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { createCategorySchema, updateCategorySchema } from '../validators/transactionValidators.js';

const router = express.Router();

router.use(authenticate);

// Both viewable
router.get('/', listCategories);

// Admin-only management
router.post('/', requireAdmin, validateRequest(createCategorySchema), createCategory);
router.patch('/:id', requireAdmin, validateRequest(updateCategorySchema), updateCategory);
router.patch('/:id/deactivate', requireAdmin, deactivateCategory);

export default router;
