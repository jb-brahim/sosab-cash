import express from 'express';
import {
  listTransfers,
  getTransferById,
  createTransfer,
  updateTransfer,
  voidTransfer,
} from '../controllers/transferController.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireAdmin } from '../middleware/authorize.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  createTransferSchema,
  updateTransferSchema,
  voidTransferSchema,
} from '../validators/transferValidators.js';

const router = express.Router();

router.use(authenticate);

// Viewers & Admins can read
router.get('/', listTransfers);
router.get('/:id', getTransferById);

// Admin-only operations
router.post('/', requireAdmin, validateRequest(createTransferSchema), createTransfer);
router.patch('/:id', requireAdmin, validateRequest(updateTransferSchema), updateTransfer);
router.patch('/:id/void', requireAdmin, validateRequest(voidTransferSchema), voidTransfer);

export default router;
