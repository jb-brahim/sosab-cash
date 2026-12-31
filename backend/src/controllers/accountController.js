import { BankAccount } from '../models/BankAccount.js';
import { Transaction } from '../models/Transaction.js';
import { Transfer } from '../models/Transfer.js';
import { Traite } from '../models/Traite.js';
import { BankReconciliation } from '../models/BankReconciliation.js';
import { AccountantNote } from '../models/AccountantNote.js';
import { balanceService } from '../services/balanceService.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export const listAccounts = async (req, res, next) => {
  try {
    const accounts = await BankAccount.find().sort({ createdAt: 1 });
    const accountsWithBalances = await Promise.all(
      accounts.map(async (acc) => {
        const bal = await balanceService.calculateAccountBalance(acc._id);
        return {
          ...acc.toObject(),
          calculatedBalance: bal.balance,
          calculatedBalanceTnd: bal.balanceTnd,
          formattedBalance: bal.formattedBalance,
        };
      })
    );

    return ApiResponse.success(res, {
      message: 'Bank accounts retrieved successfully',
      data: accountsWithBalances,
    });
  } catch (error) {
    next(error);
  }
};

export const getAccountById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const account = await BankAccount.findById(id);
    if (!account) {
      throw ApiError.notFound('Bank account not found');
    }

    const bal = await balanceService.calculateAccountBalance(account._id);
    return ApiResponse.success(res, {
      message: 'Bank account retrieved successfully',
      data: {
        ...account.toObject(),
        calculatedBalance: bal.balance,
        calculatedBalanceTnd: bal.balanceTnd,
        formattedBalance: bal.formattedBalance,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createAccount = async (req, res, next) => {
  try {
    const { name, bankName, accountNumber, currency, initialBalance, initialBalanceDate } = req.body;

    const existing = await BankAccount.findOne({ name });
    if (existing) {
      throw ApiError.conflict(`An account with name "${name}" already exists`);
    }

    const account = await BankAccount.create({
      name,
      bankName: bankName || '',
      accountNumber: accountNumber || '',
      currency: currency || 'TND',
      initialBalance: initialBalance || 0,
      initialBalanceDate: initialBalanceDate ? new Date(initialBalanceDate) : new Date('2026-01-01T00:00:00.000Z'),
    });

    return ApiResponse.created(res, {
      message: 'Bank account created successfully',
      data: account,
    });
  } catch (error) {
    next(error);
  }
};

export const updateAccount = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, bankName, accountNumber, currency, initialBalance, initialBalanceDate, isActive } = req.body;

    const account = await BankAccount.findById(id);
    if (!account) {
      throw ApiError.notFound('Bank account not found');
    }

    if (name && name !== account.name) {
      const existing = await BankAccount.findOne({ name });
      if (existing) {
        throw ApiError.conflict(`An account with name "${name}" already exists`);
      }
      account.name = name;
    }

    if (bankName !== undefined) account.bankName = bankName;
    if (accountNumber !== undefined) account.accountNumber = accountNumber;
    if (currency) account.currency = currency;
    if (initialBalance !== undefined) account.initialBalance = initialBalance;
    if (initialBalanceDate) account.initialBalanceDate = new Date(initialBalanceDate);
    if (typeof isActive === 'boolean') account.isActive = isActive;

    await account.save();

    return ApiResponse.success(res, {
      message: 'Bank account updated successfully',
      data: account,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteAccount = async (req, res, next) => {
  try {
    const { id } = req.params;
    const account = await BankAccount.findById(id);
    if (!account) {
      throw ApiError.notFound('Bank account not found');
    }

    await Promise.all([
      Transaction.deleteMany({ accountId: id }),
      Transfer.deleteMany({ $or: [{ fromAccountId: id }, { toAccountId: id }] }),
      Traite.deleteMany({ accountId: id }),
      BankReconciliation.deleteMany({ accountId: id }),
      AccountantNote.updateMany({ accountId: id }, { $set: { accountId: null } }),
      BankAccount.findByIdAndDelete(id),
    ]);

    return ApiResponse.success(res, {
      message: 'Bank account deleted successfully',
      data: { id },
    });
  } catch (error) {
    next(error);
  }
};

export const getAccountBalance = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { asOf } = req.query;

    const balanceInfo = await balanceService.calculateAccountBalance(id, asOf || null);

    return ApiResponse.success(res, {
      message: 'Account balance calculated successfully',
      data: balanceInfo,
    });
  } catch (error) {
    next(error);
  }
};
