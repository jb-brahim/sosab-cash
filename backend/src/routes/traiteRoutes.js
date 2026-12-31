import express from 'express';
import {
  listTraites,
  createTraite,
  updateTraiteStatus,
  deleteTraite,
} from '../controllers/traiteController.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireAdmin } from '../middleware/authorize.js';

const router = express.Router();

router.use(authenticate);

router.get('/', listTraites);
router.post('/', requireAdmin, createTraite);
router.patch('/:id/status', requireAdmin, updateTraiteStatus);
router.delete('/:id', requireAdmin, deleteTraite);

export default router;
