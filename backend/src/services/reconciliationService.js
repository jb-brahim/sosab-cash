import { BankReconciliation } from '../models/BankReconciliation.js';
import { BankAccount } from '../models/BankAccount.js';
import { balanceService } from './balanceService.js';
import { dateHelpers } from '../utils/dateHelpers.js';
import { moneyHelpers } from '../utils/moneyHelpers.js';
import { ApiError } from '../utils/ApiError.js';

export const reconciliationService = {
  /**
   * Dry-run check comparing statement closing balance with app's calculated balance
   */
  checkReconciliation: async ({ accountId, month, year, closingStatementBalance, openingStatementBalance = 0 }) => {
    const account = await BankAccount.findById(accountId);
    if (!account) {
      throw ApiError.notFound('Bank account not found');
    }

    const m = parseInt(month, 10);
    const y = parseInt(year, 10);
    const closingInt = parseInt(closingStatementBalance, 10);
    const openingInt = parseInt(openingStatementBalance, 10);

    const bounds = dateHelpers.getMonthBounds(y, m);
    // Calculated balance at end of this month
    const balanceInfo = await balanceService.calculateAccountBalance(accountId, bounds.endDate);

    const calculatedClosing = balanceInfo.balance;
    const difference = calculatedClosing - closingInt;
    const status = difference === 0 ? 'matched' : 'unmatched';

    return {
      accountId: account._id,
      accountName: account.name,
      currency: account.currency,
      month: m,
      year: y,
      periodEnd: bounds.endDate,
      openingStatementBalance: openingInt,
      openingStatementBalanceTnd: moneyHelpers.formatTnd(openingInt, false),
      closingStatementBalance: closingInt,
      closingStatementBalanceTnd: moneyHelpers.formatTnd(closingInt, false),
      calculatedClosingBalance: calculatedClosing,
      calculatedClosingBalanceTnd: moneyHelpers.formatTnd(calculatedClosing, false),
      difference,
      differenceTnd: moneyHelpers.formatTnd(difference, false),
      status,
      isExactMatch: difference === 0,
    };
  },

  /**
   * Save official reconciliation record
   */
  saveReconciliation: async ({ accountId, month, year, openingStatementBalance = 0, closingStatementBalance, notes, userId }) => {
    const checkResult = await reconciliationService.checkReconciliation({
      accountId,
      month,
      year,
      closingStatementBalance,
      openingStatementBalance,
    });

    const reconciliation = await BankReconciliation.findOneAndUpdate(
      { accountId, month, year },
      {
        accountId,
        month,
        year,
        openingStatementBalance: checkResult.openingStatementBalance,
        closingStatementBalance: checkResult.closingStatementBalance,
        calculatedClosingBalance: checkResult.calculatedClosingBalance,
        difference: checkResult.difference,
        status: checkResult.status,
        notes: notes || '',
        updatedBy: userId,
        $setOnInsert: { createdBy: userId },
      },
      { new: true, upsert: true, runValidators: true }
    )
      .populate('accountId', 'name bankName currency')
      .populate('createdBy', 'fullName username')
      .populate('updatedBy', 'fullName username');

    return reconciliation;
  },

  /**
   * List reconciliation history
   */
  listReconciliations: async ({ accountId, year, status }) => {
    const filter = {};
    if (accountId) filter.accountId = accountId;
    if (year) filter.year = parseInt(year, 10);
    if (status) filter.status = status;

    return BankReconciliation.find(filter)
      .populate('accountId', 'name bankName currency')
      .populate('createdBy', 'fullName username')
      .sort({ year: -1, month: -1 });
  },

  /**
   * Get single reconciliation record
   */
  getReconciliationById: async (id) => {
    const record = await BankReconciliation.findById(id)
      .populate('accountId', 'name bankName currency')
      .populate('createdBy', 'fullName username')
      .populate('updatedBy', 'fullName username');

    if (!record) {
      throw ApiError.notFound('Reconciliation record not found');
    }
    return record;
  },
};
