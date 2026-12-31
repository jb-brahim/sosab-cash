import express from 'express';
import {
  listAccounts,
  getAccountById,
  createAccount,
  updateAccount,
  deleteAccount,
  getAccountBalance,
} from '../controllers/accountController.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireAdmin } from '../middleware/authorize.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { createAccountSchema, updateAccountSchema } from '../validators/transactionValidators.js';

const router = express.Router();

router.use(authenticate);

// Viewers & Admins can read
router.get('/', listAccounts);
router.get('/:id', getAccountById);
router.get('/:id/balance', getAccountBalance);

// Admin-only operations
router.post('/', requireAdmin, validateRequest(createAccountSchema), createAccount);
router.patch('/:id', requireAdmin, validateRequest(updateAccountSchema), updateAccount);
router.delete('/:id', requireAdmin, deleteAccount);

export default router;
