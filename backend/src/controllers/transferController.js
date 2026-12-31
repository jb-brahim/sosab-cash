import { Transfer } from '../models/Transfer.js';
import { transferService } from '../services/transferService.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { auditService } from '../services/auditService.js';

export const listTransfers = async (req, res, next) => {
  try {
    const { fromAccountId, toAccountId, status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (fromAccountId) filter.fromAccountId = fromAccountId;
    if (toAccountId) filter.toAccountId = toAccountId;
    if (status) filter.status = status;

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const [transfers, totalRecords] = await Promise.all([
      Transfer.find(filter)
        .populate('fromAccountId', 'name bankName currency')
        .populate('toAccountId', 'name bankName currency')
        .populate('createdBy', 'fullName username')
        .populate('updatedBy', 'fullName username')
        .sort({ date: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Transfer.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalRecords / limitNum);

    return ApiResponse.success(res, {
      message: 'Transfers retrieved successfully',
      data: transfers,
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

export const getTransferById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const transfer = await Transfer.findById(id)
      .populate('fromAccountId', 'name bankName currency')
      .populate('toAccountId', 'name bankName currency')
      .populate('outgoingTransactionId')
      .populate('incomingTransactionId')
      .populate('createdBy', 'fullName username')
      .populate('updatedBy', 'fullName username');

    if (!transfer) {
      throw ApiError.notFound('Transfer not found');
    }

    return ApiResponse.success(res, {
      message: 'Transfer retrieved successfully',
      data: transfer,
    });
  } catch (error) {
    next(error);
  }
};

export const createTransfer = async (req, res, next) => {
  try {
    const { fromAccountId, toAccountId, amount, date, description, reference } = req.body;

    const transfer = await transferService.createTransfer({
      fromAccountId,
      toAccountId,
      amount,
      date,
      description,
      reference,
      userId: req.user._id,
    });

    await auditService.log({
      user: req.user._id,
      action: 'TRANSFER_CREATE',
      entityType: 'Transfer',
      entityId: transfer._id,
      details: {
        fromAccountId,
        toAccountId,
        amount,
        description,
      },
      req,
    });

    return ApiResponse.created(res, {
      message: 'Internal bank transfer executed successfully',
      data: transfer,
    });
  } catch (error) {
    next(error);
  }
};

export const updateTransfer = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { amount, date, description, reference } = req.body;

    const updated = await transferService.updateTransfer({
      id,
      amount,
      date,
      description,
      reference,
      userId: req.user._id,
    });

    await auditService.log({
      user: req.user._id,
      action: 'TRANSFER_UPDATE',
      entityType: 'Transfer',
      entityId: updated._id,
      details: { amount, date, description },
      req,
    });

    return ApiResponse.success(res, {
      message: 'Transfer updated successfully',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

export const voidTransfer = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { voidReason } = req.body;

    const voided = await transferService.voidTransfer({
      id,
      voidReason,
      userId: req.user._id,
    });

    await auditService.log({
      user: req.user._id,
      action: 'TRANSFER_VOID',
      entityType: 'Transfer',
      entityId: voided._id,
      details: { voidReason },
      req,
    });

    return ApiResponse.success(res, {
      message: 'Transfer voided successfully',
      data: voided,
    });
  } catch (error) {
    next(error);
  }
};
