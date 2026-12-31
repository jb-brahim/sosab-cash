import mongoose from 'mongoose';
import { BankAccount } from '../models/BankAccount.js';
import { Transaction } from '../models/Transaction.js';
import { ApiError } from '../utils/ApiError.js';
import { dateHelpers } from '../utils/dateHelpers.js';
import { moneyHelpers } from '../utils/moneyHelpers.js';

export const balanceService = {
  /**
   * Calculate balance for an individual account
   * Current Balance = Initial Balance + Total Income - Total Expenses + Incoming Transfers - Outgoing Transfers
   * @param {string|mongoose.Types.ObjectId} accountId
   * @param {Date|string|null} asOfDate - If provided, calculates balance as of end of that day
   */
  calculateAccountBalance: async (accountId, asOfDate = null) => {
    const account = await BankAccount.findById(accountId);
    if (!account) {
      throw ApiError.notFound('Bank account not found');
    }

    const matchFilter = {
      accountId: new mongoose.Types.ObjectId(accountId),
      status: 'active',
      date: { $gte: new Date(account.initialBalanceDate) },
    };

    if (asOfDate) {
      const endOfDay = dateHelpers.getEndOfDay(asOfDate);
      if (endOfDay < new Date(account.initialBalanceDate)) {
        return {
          accountId: account._id,
          accountName: account.name,
          bankName: account.bankName || '',
          currency: account.currency,
          initialBalance: account.initialBalance,
          initialBalanceTnd: moneyHelpers.formatTnd(account.initialBalance, false),
          initialBalanceDate: account.initialBalanceDate,
          totalIncome: 0,
          totalIncomeTnd: moneyHelpers.formatTnd(0, false),
          totalExpense: 0,
          totalExpenseTnd: moneyHelpers.formatTnd(0, false),
          totalIncomingTransfer: 0,
          totalOutgoingTransfer: 0,
          balance: 0,
          balanceTnd: moneyHelpers.formatTnd(0, false),
          formattedBalance: moneyHelpers.formatTnd(0, true),
          transactionCount: 0,
          asOfDate: dateHelpers.formatISODate(asOfDate),
        };
      }
      matchFilter.date.$lte = endOfDay;
    }

    const result = await Transaction.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: null,
          totalIncome: {
            $sum: {
              $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0],
            },
          },
          totalExpense: {
            $sum: {
              $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0],
            },
          },
          totalIncomingTransfer: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$type', 'transfer'] },
                    { $eq: ['$transferDirection', 'incoming'] },
                  ],
                },
                '$amount',
                0,
              ],
            },
          },
          totalOutgoingTransfer: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$type', 'transfer'] },
                    { $eq: ['$transferDirection', 'outgoing'] },
                  ],
                },
                '$amount',
                0,
              ],
            },
          },
          transactionCount: { $sum: 1 },
        },
      },
    ]);

    const stats = result[0] || {
      totalIncome: 0,
      totalExpense: 0,
      totalIncomingTransfer: 0,
      totalOutgoingTransfer: 0,
      transactionCount: 0,
    };

    // Calculate current balance in integer millimes
    const currentBalanceMillimes =
      account.initialBalance +
      stats.totalIncome -
      stats.totalExpense +
      stats.totalIncomingTransfer -
      stats.totalOutgoingTransfer;

    return {
      accountId: account._id,
      accountName: account.name,
      bankName: account.bankName || '',
      currency: account.currency,
      initialBalance: account.initialBalance,
      initialBalanceTnd: moneyHelpers.formatTnd(account.initialBalance, false),
      initialBalanceDate: account.initialBalanceDate,
      totalIncome: stats.totalIncome,
      totalIncomeTnd: moneyHelpers.formatTnd(stats.totalIncome, false),
      totalExpense: stats.totalExpense,
      totalExpenseTnd: moneyHelpers.formatTnd(stats.totalExpense, false),
      totalIncomingTransfer: stats.totalIncomingTransfer,
      totalOutgoingTransfer: stats.totalOutgoingTransfer,
      balance: currentBalanceMillimes,
      balanceTnd: moneyHelpers.formatTnd(currentBalanceMillimes, false),
      formattedBalance: moneyHelpers.formatTnd(currentBalanceMillimes, true),
      transactionCount: stats.transactionCount,
      asOfDate: asOfDate ? dateHelpers.formatISODate(asOfDate) : null,
    };
  },

  /**
   * Calculate consolidated company total balance across all active accounts
   */
  calculateTotalBalance: async (asOfDate = null) => {
    const activeAccounts = await BankAccount.find({ isActive: true });
    let totalBalanceMillimes = 0;
    const accountsData = [];

    for (const acc of activeAccounts) {
      const accBalance = await balanceService.calculateAccountBalance(acc._id, asOfDate);
      totalBalanceMillimes += accBalance.balance;
      accountsData.push(accBalance);
    }

    return {
      totalBalance: totalBalanceMillimes,
      totalBalanceTnd: moneyHelpers.formatTnd(totalBalanceMillimes, false),
      formattedTotalBalance: moneyHelpers.formatTnd(totalBalanceMillimes, true),
      currency: 'TND',
      asOfDate: asOfDate ? dateHelpers.formatISODate(asOfDate) : null,
      accounts: accountsData,
    };
  },
};
