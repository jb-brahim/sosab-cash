import express from 'express';
import {
  getMonthlyReport,
  getYearlyReport,
  getAccountReport,
  getCashFlowReport,
} from '../controllers/reportController.js';
import { authenticate } from '../middleware/authenticate.js';

const router = express.Router();

router.use(authenticate);

router.get('/monthly', getMonthlyReport);
router.get('/yearly', getYearlyReport);
router.get('/account', getAccountReport);
router.get('/cash-flow', getCashFlowReport);

export default router;
