import express from 'express';
import {
  checkReconciliation,
  createReconciliation,
  listReconciliations,
  getReconciliationById,
  updateReconciliation,
} from '../controllers/reconciliationController.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireAdmin } from '../middleware/authorize.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  checkReconciliationSchema,
  createReconciliationSchema,
  updateReconciliationSchema,
} from '../validators/reconciliationValidators.js';

const router = express.Router();

router.use(authenticate);

// Verification check & listing (viewers and admins can inspect)
router.get('/check', validateRequest(checkReconciliationSchema), checkReconciliation);
router.get('/', listReconciliations);
router.get('/:id', getReconciliationById);

// Modifying reconciliation records is strictly admin only
router.post('/', requireAdmin, validateRequest(createReconciliationSchema), createReconciliation);
router.patch('/:id', requireAdmin, validateRequest(updateReconciliationSchema), updateReconciliation);

export default router;
