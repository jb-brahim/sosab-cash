import express from 'express';
import {
  listTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  voidTransaction,
} from '../controllers/transactionController.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireAdmin } from '../middleware/authorize.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  createTransactionSchema,
  updateTransactionSchema,
  voidTransactionSchema,
} from '../validators/transactionValidators.js';

const router = express.Router();

router.use(authenticate);

// Read transactions (accessible by both admin and viewer)
router.get('/', listTransactions);
router.get('/:id', getTransactionById);

// Write transactions (admin only)
router.post('/', requireAdmin, validateRequest(createTransactionSchema), createTransaction);
router.patch('/:id', requireAdmin, validateRequest(updateTransactionSchema), updateTransaction);
router.patch('/:id/void', requireAdmin, validateRequest(voidTransactionSchema), voidTransaction);

export default router;
