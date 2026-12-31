import mongoose from 'mongoose';
import { Transaction } from '../models/Transaction.js';
import { BankAccount } from '../models/BankAccount.js';
import { Category } from '../models/Category.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { dateHelpers } from '../utils/dateHelpers.js';
import { auditService } from '../services/auditService.js';

export const listTransactions = async (req, res, next) => {
  try {
    const {
      accountId,
      type,
      category,
      startDate,
      endDate,
      month,
      year,
      status,
      search,
      page = 1,
      limit = 20,
      sortBy = 'date',
      sortOrder = 'desc',
    } = req.query;

    const filter = {};

    if (accountId) {
      filter.accountId = new mongoose.Types.ObjectId(accountId);
    }
    if (type) {
      filter.type = type;
    }
    if (category) {
      filter.category = new mongoose.Types.ObjectId(category);
    }
    if (status) {
      filter.status = status;
    }

    // Date range filtering
    if (month && year) {
      const bounds = dateHelpers.getMonthBounds(year, month);
      filter.date = { $gte: bounds.startDate, $lte: bounds.endDate };
    } else if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = dateHelpers.getStartOfDay(startDate);
      if (endDate) filter.date.$lte = dateHelpers.getEndOfDay(endDate);
    }

    // Text search on description or reference
    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      filter.$or = [{ description: searchRegex }, { reference: searchRegex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const sortDirection = sortOrder.toLowerCase() === 'asc' ? 1 : -1;
    const sort = { [sortBy]: sortDirection };
    if (sortBy !== '_id') {
      sort._id = sortDirection; // deterministic chronological tie-breaker
    }

    const [transactions, totalRecords] = await Promise.all([
      Transaction.find(filter)
        .populate('accountId', 'name bankName currency')
        .populate('category', 'name type')
        .populate('createdBy', 'fullName username')
        .populate('updatedBy', 'fullName username')
        .sort(sort)
        .skip(skip)
        .limit(limitNum),
      Transaction.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalRecords / limitNum);

    return ApiResponse.success(res, {
      message: 'Transactions retrieved successfully',
      data: transactions,
      meta: {
        page: pageNum,
        limit: limitNum,
        totalRecords,
        totalPages,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getTransactionById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const transaction = await Transaction.findById(id)
      .populate('accountId', 'name bankName currency')
      .populate('category', 'name type')
      .populate('createdBy', 'fullName username')
      .populate('updatedBy', 'fullName username');

    if (!transaction) {
      throw ApiError.notFound('Transaction not found');
    }

    return ApiResponse.success(res, {
      message: 'Transaction retrieved successfully',
      data: transaction,
    });
  } catch (error) {
    next(error);
  }
};

export const createTransaction = async (req, res, next) => {
  try {
    const { accountId, type, amount, date, category, description, reference, notes } = req.body;

    // Validate account
    const account = await BankAccount.findById(accountId);
    if (!account) {
      throw ApiError.notFound('Bank account not found');
    }
    if (!account.isActive) {
      throw ApiError.badRequest('Cannot add transaction to an inactive bank account');
    }

    const txDate = new Date(date);
    if (txDate < new Date(account.initialBalanceDate)) {
      throw ApiError.badRequest(
        `Transaction date cannot be earlier than the account initial balance date (${account.initialBalanceDate.toISOString().split('T')[0]})`
      );
    }

    // Validate category matches transaction type
    const categoryDoc = await Category.findById(category);
    if (!categoryDoc) {
      throw ApiError.notFound('Category not found');
    }
    if (categoryDoc.type !== type) {
      throw ApiError.badRequest(
        `Category "${categoryDoc.name}" is designated for ${categoryDoc.type}, not ${type}`
      );
    }

    const transaction = await Transaction.create({
      accountId,
      type,
      amount,
      date: txDate,
      category,
      description,
      reference: reference || '',
      notes: notes || '',
      createdBy: req.user._id,
      status: 'active',
    });

    const populated = await Transaction.findById(transaction._id)
      .populate('accountId', 'name bankName currency')
      .populate('category', 'name type')
      .populate('createdBy', 'fullName username');

    await auditService.log({
      user: req.user._id,
      action: 'TRANSACTION_CREATE',
      entityType: 'Transaction',
      entityId: transaction._id,
      details: {
        type: transaction.type,
        amount: transaction.amount,
        accountId: transaction.accountId,
        description: transaction.description,
      },
      req,
    });

    return ApiResponse.created(res, {
      message: `${type === 'income' ? 'Income' : 'Expense'} transaction recorded successfully`,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

export const updateTransaction = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { amount, date, category, description, reference, notes } = req.body;

    const transaction = await Transaction.findById(id);
    if (!transaction) {
      throw ApiError.notFound('Transaction not found');
    }

    if (transaction.status === 'voided') {
      throw ApiError.badRequest('Voided transactions cannot be modified');
    }

    if (transaction.type === 'transfer') {
      throw ApiError.badRequest('Please use the transfer endpoints to modify internal transfers');
    }

    if (category) {
      const catDoc = await Category.findById(category);
      if (!catDoc) throw ApiError.notFound('Category not found');
      if (catDoc.type !== transaction.type) {
        throw ApiError.badRequest(
          `Category "${catDoc.name}" is designated for ${catDoc.type}, not ${transaction.type}`
        );
      }
      transaction.category = category;
    }

    if (date) {
      const account = await BankAccount.findById(transaction.accountId);
      const newDate = new Date(date);
      if (account && newDate < new Date(account.initialBalanceDate)) {
        throw ApiError.badRequest('Transaction date cannot precede account initial balance date');
      }
      transaction.date = newDate;
    }

    if (amount !== undefined) transaction.amount = amount;
    if (description) transaction.description = description;
    if (reference !== undefined) transaction.reference = reference;
    if (notes !== undefined) transaction.notes = notes;
    transaction.updatedBy = req.user._id;

    await transaction.save();

    await auditService.log({
      user: req.user._id,
      action: 'TRANSACTION_UPDATE',
      entityType: 'Transaction',
      entityId: transaction._id,
      details: {
        amount: transaction.amount,
        date: transaction.date,
        description: transaction.description,
      },
      req,
    });

    const updated = await Transaction.findById(id)
      .populate('accountId', 'name bankName currency')
      .populate('category', 'name type')
      .populate('updatedBy', 'fullName username');

    return ApiResponse.success(res, {
      message: 'Transaction updated successfully',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

export const voidTransaction = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { voidReason } = req.body;

    const transaction = await Transaction.findById(id);
    if (!transaction) {
      throw ApiError.notFound('Transaction not found');
    }

    if (transaction.status === 'voided') {
      throw ApiError.badRequest('Transaction is already voided');
    }

    if (transaction.type === 'transfer') {
      throw ApiError.badRequest('Please use the transfer void endpoint to void an entire transfer');
    }

    transaction.status = 'voided';
    transaction.voidReason = voidReason;
    transaction.updatedBy = req.user._id;

    await transaction.save();

    await auditService.log({
      user: req.user._id,
      action: 'TRANSACTION_VOID',
      entityType: 'Transaction',
      entityId: transaction._id,
      details: {
        voidReason,
        amount: transaction.amount,
        type: transaction.type,
      },
      req,
    });

    return ApiResponse.success(res, {
      message: 'Transaction voided successfully',
      data: transaction,
    });
  } catch (error) {
    next(error);
  }
};
