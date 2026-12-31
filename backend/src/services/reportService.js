import mongoose from 'mongoose';
import { BankAccount } from '../models/BankAccount.js';
import { Transaction } from '../models/Transaction.js';
import { balanceService } from './balanceService.js';
import { dateHelpers } from '../utils/dateHelpers.js';
import { moneyHelpers } from '../utils/moneyHelpers.js';

export const reportService = {
  /**
   * Generate comprehensive monthly financial report
   */
  getMonthlyReport: async ({ year, month, accountId = null }) => {
    const { year: rYear, month: rMonth } = dateHelpers.parseMonthYear(year, month);
    const bounds = dateHelpers.getMonthBounds(rYear, rMonth);

    // Day before month starts = opening balance date
    const openingDate = new Date(bounds.startDate.getTime() - 1);
    const closingDate = bounds.endDate;

    const accounts = await BankAccount.find({ isActive: true });
    const targetAccounts = accountId
      ? accounts.filter((a) => a._id.toString() === accountId)
      : accounts;

    const accountsReport = [];
    let combinedOpeningBalance = 0;
    let combinedClosingBalance = 0;
    let combinedIncome = 0;
    let combinedExpense = 0;
    let totalIncomeCount = 0;
    let totalExpenseCount = 0;

    for (const acc of targetAccounts) {
      // Opening balance = historical balance as of openingDate
      const openBal = await balanceService.calculateAccountBalance(acc._id, openingDate);
      // Closing balance = historical balance as of closingDate
      const closeBal = await balanceService.calculateAccountBalance(acc._id, closingDate);

      // Month transactions for this account
      const [accStats] = await Transaction.aggregate([
        {
          $match: {
            accountId: acc._id,
            status: 'active',
            date: { $gte: bounds.startDate, $lte: bounds.endDate },
          },
        },
        {
          $group: {
            _id: null,
            income: {
              $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] },
            },
            expense: {
              $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] },
            },
            incomingTransfers: {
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
            outgoingTransfers: {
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
            incomeCount: {
              $sum: { $cond: [{ $eq: ['$type', 'income'] }, 1, 0] },
            },
            expenseCount: {
              $sum: { $cond: [{ $eq: ['$type', 'expense'] }, 1, 0] },
            },
          },
        },
      ]);

      const income = accStats?.income || 0;
      const expense = accStats?.expense || 0;
      const incomingTransfers = accStats?.incomingTransfers || 0;
      const outgoingTransfers = accStats?.outgoingTransfers || 0;
      const incCount = accStats?.incomeCount || 0;
      const expCount = accStats?.expenseCount || 0;

      combinedOpeningBalance += openBal.balance;
      combinedClosingBalance += closeBal.balance;
      combinedIncome += income;
      combinedExpense += expense;
      totalIncomeCount += incCount;
      totalExpenseCount += expCount;

      accountsReport.push({
        accountId: acc._id,
        accountName: acc.name,
        currency: acc.currency,
        openingBalance: openBal.balance,
        openingBalanceTnd: moneyHelpers.formatTnd(openBal.balance, false),
        closingBalance: closeBal.balance,
        closingBalanceTnd: moneyHelpers.formatTnd(closeBal.balance, false),
        totalIncome: income,
        totalIncomeTnd: moneyHelpers.formatTnd(income, false),
        totalExpense: expense,
        totalExpenseTnd: moneyHelpers.formatTnd(expense, false),
        incomingTransfers,
        incomingTransfersTnd: moneyHelpers.formatTnd(incomingTransfers, false),
        outgoingTransfers,
        outgoingTransfersTnd: moneyHelpers.formatTnd(outgoingTransfers, false),
        netMovement: income - expense + incomingTransfers - outgoingTransfers,
        netMovementTnd: moneyHelpers.formatTnd(
          income - expense + incomingTransfers - outgoingTransfers,
          false
        ),
        incomeCount: incCount,
        expenseCount: expCount,
      });
    }

    // Category breakdown during this month
    const categoryMatch = {
      status: 'active',
      date: { $gte: bounds.startDate, $lte: bounds.endDate },
      type: { $in: ['income', 'expense'] },
    };
    if (accountId) {
      categoryMatch.accountId = new mongoose.Types.ObjectId(accountId);
    }

    const categoryBreakdown = await Transaction.aggregate([
      { $match: categoryMatch },
      {
        $group: {
          _id: '$category',
          type: { $first: '$type' },
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'categoryInfo',
        },
      },
      { $unwind: '$categoryInfo' },
      {
        $project: {
          categoryId: '$_id',
          categoryName: '$categoryInfo.name',
          type: 1,
          totalAmount: 1,
          count: 1,
        },
      },
      { $sort: { totalAmount: -1 } },
    ]);

    const formattedCategoryBreakdown = categoryBreakdown.map((cat) => ({
      ...cat,
      totalAmountTnd: moneyHelpers.formatTnd(cat.totalAmount, false),
    }));

    const combinedNetMovement = combinedIncome - combinedExpense;

    return {
      period: {
        year: rYear,
        month: rMonth,
        startDate: bounds.startDate,
        endDate: bounds.endDate,
      },
      combined: {
        openingBalance: combinedOpeningBalance,
        openingBalanceTnd: moneyHelpers.formatTnd(combinedOpeningBalance, false),
        closingBalance: combinedClosingBalance,
        closingBalanceTnd: moneyHelpers.formatTnd(combinedClosingBalance, false),
        income: combinedIncome,
        incomeTnd: moneyHelpers.formatTnd(combinedIncome, false),
        expenses: combinedExpense,
        expensesTnd: moneyHelpers.formatTnd(combinedExpense, false),
        netMovement: combinedNetMovement,
        netMovementTnd: moneyHelpers.formatTnd(combinedNetMovement, false),
        totalIncomeTransactions: totalIncomeCount,
        totalExpenseTransactions: totalExpenseCount,
      },
      accounts: accountsReport,
      categories: formattedCategoryBreakdown,
    };
  },

  /**
   * Yearly report
   */
  getYearlyReport: async ({ year, accountId = null }) => {
    const y = year ? parseInt(year, 10) : new Date().getUTCFullYear();
    const bounds = dateHelpers.getYearBounds(y);

    const matchQuery = {
      status: 'active',
      date: { $gte: bounds.startDate, $lte: bounds.endDate },
      type: { $in: ['income', 'expense'] },
    };
    if (accountId) {
      matchQuery.accountId = new mongoose.Types.ObjectId(accountId);
    }

    const [stats] = await Transaction.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: null,
          totalIncome: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] } },
          totalExpense: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } },
          incomeCount: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, 1, 0] } },
          expenseCount: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, 1, 0] } },
        },
      },
    ]);

    const totalIncome = stats?.totalIncome || 0;
    const totalExpense = stats?.totalExpense || 0;
    const net = totalIncome - totalExpense;

    return {
      year: y,
      totalIncome,
      totalIncomeTnd: moneyHelpers.formatTnd(totalIncome, false),
      totalExpense,
      totalExpenseTnd: moneyHelpers.formatTnd(totalExpense, false),
      netMovement: net,
      netMovementTnd: moneyHelpers.formatTnd(net, false),
      incomeTransactionsCount: stats?.incomeCount || 0,
      expenseTransactionsCount: stats?.expenseCount || 0,
    };
  },
};
