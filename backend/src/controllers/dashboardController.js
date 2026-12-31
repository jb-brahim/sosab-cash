import { dashboardService } from '../services/dashboardService.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export const getDashboardSummary = async (req, res, next) => {
  try {
    const { year, month, accountId } = req.query;
    const summary = await dashboardService.getSummary({ year, month, accountId });
    return ApiResponse.success(res, {
      message: 'Dashboard summary retrieved successfully',
      data: summary,
    });
  } catch (error) {
    next(error);
  }
};

export const getMonthlyChart = async (req, res, next) => {
  try {
    const { year, accountId } = req.query;
    const chart = await dashboardService.getMonthlyChart(year, accountId);
    return ApiResponse.success(res, {
      message: 'Monthly chart data retrieved successfully',
      data: chart,
    });
  } catch (error) {
    next(error);
  }
};

export const getAccountComparison = async (req, res, next) => {
  try {
    const comparison = await dashboardService.getAccountComparison();
    return ApiResponse.success(res, {
      message: 'Account comparison retrieved successfully',
      data: comparison,
    });
  } catch (error) {
    next(error);
  }
};

export const getRecentTransactions = async (req, res, next) => {
  try {
    const { limit = 10, accountId } = req.query;
    const filter = { status: 'active' };
    if (accountId) filter.accountId = accountId;

    const { Transaction } = await import('../models/Transaction.js');
    const recent = await Transaction.find(filter)
      .populate('accountId', 'name bankName currency')
      .populate('category', 'name type')
      .sort({ date: -1, createdAt: -1 })
      .limit(parseInt(limit, 10));

    return ApiResponse.success(res, {
      message: 'Recent transactions retrieved successfully',
      data: recent,
    });
  } catch (error) {
    next(error);
  }
};
