import express from 'express';
import {
  getDashboardSummary,
  getMonthlyChart,
  getAccountComparison,
  getRecentTransactions,
} from '../controllers/dashboardController.js';
import { authenticate } from '../middleware/authenticate.js';

const router = express.Router();

router.use(authenticate);

router.get('/summary', getDashboardSummary);
router.get('/monthly-chart', getMonthlyChart);
router.get('/account-comparison', getAccountComparison);
router.get('/recent-transactions', getRecentTransactions);

export default router;
