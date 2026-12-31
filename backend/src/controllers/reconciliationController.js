import { reconciliationService } from '../services/reconciliationService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { auditService } from '../services/auditService.js';

export const checkReconciliation = async (req, res, next) => {
  try {
    const { accountId, month, year, closingStatementBalance, openingStatementBalance } = req.query;
    const result = await reconciliationService.checkReconciliation({
      accountId,
      month,
      year,
      closingStatementBalance,
      openingStatementBalance,
    });

    return ApiResponse.success(res, {
      message: 'Reconciliation balance check completed',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const createReconciliation = async (req, res, next) => {
  try {
    const { accountId, month, year, openingStatementBalance, closingStatementBalance, notes } = req.body;
    const record = await reconciliationService.saveReconciliation({
      accountId,
      month,
      year,
      openingStatementBalance,
      closingStatementBalance,
      notes,
      userId: req.user._id,
    });

    await auditService.log({
      user: req.user._id,
      action: 'RECONCILIATION_SAVE',
      entityType: 'BankReconciliation',
      entityId: record._id,
      details: { accountId, month, year, status: record.status, difference: record.difference },
      req,
    });

    return ApiResponse.created(res, {
      message: 'Bank reconciliation saved successfully',
      data: record,
    });
  } catch (error) {
    next(error);
  }
};

export const listReconciliations = async (req, res, next) => {
  try {
    const { accountId, year, status } = req.query;
    const list = await reconciliationService.listReconciliations({ accountId, year, status });
    return ApiResponse.success(res, {
      message: 'Reconciliation records retrieved successfully',
      data: list,
    });
  } catch (error) {
    next(error);
  }
};

export const getReconciliationById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const record = await reconciliationService.getReconciliationById(id);
    return ApiResponse.success(res, {
      message: 'Reconciliation details retrieved successfully',
      data: record,
    });
  } catch (error) {
    next(error);
  }
};

export const updateReconciliation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { openingStatementBalance, closingStatementBalance, notes } = req.body;

    const record = await reconciliationService.getReconciliationById(id);
    const updated = await reconciliationService.saveReconciliation({
      accountId: record.accountId._id || record.accountId,
      month: record.month,
      year: record.year,
      openingStatementBalance: openingStatementBalance !== undefined ? openingStatementBalance : record.openingStatementBalance,
      closingStatementBalance: closingStatementBalance !== undefined ? closingStatementBalance : record.closingStatementBalance,
      notes: notes !== undefined ? notes : record.notes,
      userId: req.user._id,
    });

    return ApiResponse.success(res, {
      message: 'Reconciliation record updated successfully',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};
