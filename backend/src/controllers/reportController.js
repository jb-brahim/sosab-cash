import { reportService } from '../services/reportService.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export const getMonthlyReport = async (req, res, next) => {
  try {
    const { year, month, accountId } = req.query;
    const report = await reportService.getMonthlyReport({ year, month, accountId });
    return ApiResponse.success(res, {
      message: 'Monthly financial report retrieved successfully',
      data: report,
    });
  } catch (error) {
    next(error);
  }
};

export const getYearlyReport = async (req, res, next) => {
  try {
    const { year, accountId } = req.query;
    const report = await reportService.getYearlyReport({ year, accountId });
    return ApiResponse.success(res, {
      message: 'Yearly financial report retrieved successfully',
      data: report,
    });
  } catch (error) {
    next(error);
  }
};

export const getAccountReport = async (req, res, next) => {
  try {
    const { accountId, year, month } = req.query;
    const report = await reportService.getMonthlyReport({ year, month, accountId });
    return ApiResponse.success(res, {
      message: 'Account financial report retrieved successfully',
      data: report,
    });
  } catch (error) {
    next(error);
  }
};

export const getCashFlowReport = async (req, res, next) => {
  try {
    const { year, month } = req.query;
    const report = await reportService.getMonthlyReport({ year, month });
    return ApiResponse.success(res, {
      message: 'Cash flow report retrieved successfully',
      data: {
        period: report.period,
        cashFlow: report.combined,
        accounts: report.accounts,
      },
    });
  } catch (error) {
    next(error);
  }
};
