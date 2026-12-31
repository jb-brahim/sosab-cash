import mongoose from 'mongoose';
import { Transaction } from '../models/Transaction.js';
import { BankAccount } from '../models/BankAccount.js';
import { balanceService } from './balanceService.js';
import { dateHelpers } from '../utils/dateHelpers.js';
import { moneyHelpers } from '../utils/moneyHelpers.js';

export const dashboardService = {
  /**
   * Main dashboard summary
   */
  getSummary: async ({ year, month, accountId = null }) => {
    const isFullYear = month === 'all' || month === 0 || month === '0';
    const curYear = year ? parseInt(year, 10) : new Date().getUTCFullYear();
    const curMonth = isFullYear
      ? null
      : dateHelpers.parseMonthYear(year, month).month;

    // Current period bounds (full year or single month)
    const curBounds = isFullYear
      ? {
          startDate: new Date(Date.UTC(curYear, 0, 1, 0, 0, 0, 0)),
          endDate: new Date(Date.UTC(curYear, 11, 31, 23, 59, 59, 999)),
        }
      : dateHelpers.getMonthBounds(curYear, curMonth);

    // Previous period bounds
    const prevMonth = isFullYear ? null : curMonth === 1 ? 12 : curMonth - 1;
    const prevYear = isFullYear ? curYear - 1 : curMonth === 1 ? curYear - 1 : curYear;
    const prevBounds = isFullYear
      ? {
          startDate: new Date(Date.UTC(prevYear, 0, 1, 0, 0, 0, 0)),
          endDate: new Date(Date.UTC(prevYear, 11, 31, 23, 59, 59, 999)),
        }
      : dateHelpers.getMonthBounds(prevYear, prevMonth);

    // Filter builder for month aggregations (exclude transfers from company income/expense)
    const buildMonthQuery = (bounds) => {
      const q = {
        status: 'active',
        date: { $gte: bounds.startDate, $lte: bounds.endDate },
        type: { $in: ['income', 'expense'] },
      };
      if (accountId) {
        q.accountId = new mongoose.Types.ObjectId(accountId);
      }
      return q;
    };

    // Current month income, expenses & transfers (transfers excluded from company income/expense, tracked separately for per-account credit/debit)
    const buildAllTxMonthQuery = (bounds) => {
      const q = {
        status: 'active',
        date: { $gte: bounds.startDate, $lte: bounds.endDate },
      };
      if (accountId) {
        q.accountId = new mongoose.Types.ObjectId(accountId);
      }
      return q;
    };

    const [curMonthStats] = await Transaction.aggregate([
      { $match: buildAllTxMonthQuery(curBounds) },
      {
        $group: {
          _id: null,
          totalIncome: {
            $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] },
          },
          totalExpense: {
            $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] },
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
          count: {
            $sum: {
              $cond: [{ $in: ['$type', ['income', 'expense']] }, 1, 0],
            },
          },
        },
      },
    ]);

    // Previous month income & expenses
    const [prevMonthStats] = await Transaction.aggregate([
      { $match: buildMonthQuery(prevBounds) },
      {
        $group: {
          _id: null,
          totalIncome: {
            $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] },
          },
          totalExpense: {
            $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] },
          },
        },
      },
    ]);

    const curIncome = curMonthStats?.totalIncome || 0;
    const curExpense = curMonthStats?.totalExpense || 0;
    const curIncomingTransfer = curMonthStats?.totalIncomingTransfer || 0;
    const curOutgoingTransfer = curMonthStats?.totalOutgoingTransfer || 0;
    const curCredit = accountId ? curIncome + curIncomingTransfer : curIncome;
    const curDebit = accountId ? curExpense + curOutgoingTransfer : curExpense;
    const curNet = curIncome - curExpense;
    const txCount = curMonthStats?.count || 0;

    const prevIncome = prevMonthStats?.totalIncome || 0;
    const prevExpense = prevMonthStats?.totalExpense || 0;
    const prevNet = prevIncome - prevExpense;

    // Calculate changes
    const incomeDiff = curIncome - prevIncome;
    const expenseDiff = curExpense - prevExpense;
    const netDiff = curNet - prevNet;

    const incomePercentChange =
      prevIncome > 0 ? parseFloat((((curIncome - prevIncome) / prevIncome) * 100).toFixed(2)) : null;
    const expensePercentChange =
      prevExpense > 0 ? parseFloat((((curExpense - prevExpense) / prevExpense) * 100).toFixed(2)) : null;

    // Balances as of the end of the selected period (month or full year)
    const totalBalanceInfo = await balanceService.calculateTotalBalance(curBounds.endDate);
    const accounts = totalBalanceInfo.accounts;

    // Recent transactions for the selected month (and account if specified)
    const recentTxFilter = {
      status: 'active',
      date: { $gte: curBounds.startDate, $lte: curBounds.endDate },
    };
    if (accountId) recentTxFilter.accountId = accountId;

    const recentTransactions = await Transaction.find(recentTxFilter)
      .populate('accountId', 'name bankName')
      .populate('category', 'name type')
      .sort({ date: -1, createdAt: -1 })
      .limit(10);

    return {
      period: {
        year: curYear,
        month: curMonth,
        isFullYear,
        startDate: curBounds.startDate,
        endDate: curBounds.endDate,
      },
      balances: {
        totalBalance: totalBalanceInfo.totalBalance,
        totalBalanceTnd: totalBalanceInfo.totalBalanceTnd,
        formattedTotalBalance: totalBalanceInfo.formattedTotalBalance,
        accounts: accounts.map((acc) => ({
          accountId: acc.accountId,
          accountName: acc.accountName,
          bankName: acc.bankName,
          balance: acc.balance,
          balanceTnd: acc.balanceTnd,
          formattedBalance: acc.formattedBalance,
        })),
      },
      currentMonth: {
        income: curIncome,
        incomeTnd: moneyHelpers.formatTnd(curIncome, false),
        expenses: curExpense,
        expensesTnd: moneyHelpers.formatTnd(curExpense, false),
        incomingTransfers: curIncomingTransfer,
        outgoingTransfers: curOutgoingTransfer,
        credit: curCredit,
        creditTnd: moneyHelpers.formatTnd(curCredit, false),
        debit: curDebit,
        debitTnd: moneyHelpers.formatTnd(curDebit, false),
        netCashFlow: curNet,
        netCashFlowTnd: moneyHelpers.formatTnd(curNet, false),
        transactionCount: txCount,
      },
      previousMonth: {
        year: prevYear,
        month: prevMonth,
        income: prevIncome,
        incomeTnd: moneyHelpers.formatTnd(prevIncome, false),
        expenses: prevExpense,
        expensesTnd: moneyHelpers.formatTnd(prevExpense, false),
        netMovement: prevNet,
        netMovementTnd: moneyHelpers.formatTnd(prevNet, false),
      },
      comparison: {
        incomeAbsoluteDiff: incomeDiff,
        incomeAbsoluteDiffTnd: moneyHelpers.formatTnd(incomeDiff, false),
        incomePercentChange,
        expenseAbsoluteDiff: expenseDiff,
        expenseAbsoluteDiffTnd: moneyHelpers.formatTnd(expenseDiff, false),
        expensePercentChange,
        netDiff,
        netDiffTnd: moneyHelpers.formatTnd(netDiff, false),
      },
      recentTransactions,
    };
  },

  /**
   * 12-month chart data for a specified year
   */
  getMonthlyChart: async (year, accountId = null) => {
    const y = year ? parseInt(year, 10) : new Date().getUTCFullYear();
    const chartData = [];

    for (let m = 1; m <= 12; m++) {
      const bounds = dateHelpers.getMonthBounds(y, m);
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
            income: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] } },
            expense: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } },
          },
        },
      ]);

      const income = stats?.income || 0;
      const expense = stats?.expense || 0;
      const net = income - expense;

      chartData.push({
        month: m,
        monthName: new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-US', { month: 'short' }),
        income,
        incomeTnd: moneyHelpers.millimesToTnd(income),
        expense,
        expenseTnd: moneyHelpers.millimesToTnd(expense),
        net,
        netTnd: moneyHelpers.millimesToTnd(net),
      });
    }

    return {
      year: y,
      months: chartData,
    };
  },

  /**
   * Account comparison data
   */
  getAccountComparison: async () => {
    const totalInfo = await balanceService.calculateTotalBalance();
    const totalBalance = totalInfo.totalBalance;

    const accountsComparison = totalInfo.accounts.map((acc) => {
      const sharePercentage =
        totalBalance > 0 ? parseFloat(((acc.balance / totalBalance) * 100).toFixed(2)) : 0;

      return {
        accountId: acc.accountId,
        accountName: acc.accountName,
        balance: acc.balance,
        balanceTnd: acc.balanceTnd,
        formattedBalance: acc.formattedBalance,
        sharePercentage,
      };
    });

    return {
      totalBalance: totalInfo.totalBalance,
      totalBalanceTnd: totalInfo.totalBalanceTnd,
      formattedTotalBalance: totalInfo.formattedTotalBalance,
      accounts: accountsComparison,
    };
  },
};
