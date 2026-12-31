import mongoose from 'mongoose';
import { Transfer } from '../models/Transfer.js';
import { Transaction } from '../models/Transaction.js';
import { BankAccount } from '../models/BankAccount.js';
import { ApiError } from '../utils/ApiError.js';

export const transferService = {
  /**
   * Create atomic transfer between two bank accounts
   */
  createTransfer: async ({ fromAccountId, toAccountId, amount, date, description, reference, userId }) => {
    if (fromAccountId.toString() === toAccountId.toString()) {
      throw ApiError.badRequest('Source and destination accounts must be different');
    }

    const [fromAccount, toAccount] = await Promise.all([
      BankAccount.findById(fromAccountId),
      BankAccount.findById(toAccountId),
    ]);

    if (!fromAccount || !fromAccount.isActive) {
      throw ApiError.badRequest('Source bank account not found or inactive');
    }
    if (!toAccount || !toAccount.isActive) {
      throw ApiError.badRequest('Destination bank account not found or inactive');
    }

    const transferDate = new Date(date);
    if (
      transferDate < new Date(fromAccount.initialBalanceDate) ||
      transferDate < new Date(toAccount.initialBalanceDate)
    ) {
      throw ApiError.badRequest('Transfer date cannot precede initial balance dates of the accounts');
    }

    // Check if the current MongoDB connection supports multi-document transactions (replica set)
    const isReplicaSet = mongoose.connection.client?.topology?.description?.type === 'ReplicaSetWithPrimary';
    let session = null;
    if (isReplicaSet) {
      try {
        session = await mongoose.startSession();
        session.startTransaction();
      } catch (e) {
        session = null;
      }
    }

    try {
      const opts = session ? { session } : {};

      // 1. Create Transfer record
      const transfer = new Transfer({
        fromAccountId,
        toAccountId,
        amount,
        date: transferDate,
        description,
        reference: reference || '',
        createdBy: userId,
        status: 'active',
      });

      // 2. Create outgoing movement on source account
      const outgoingTx = new Transaction({
        accountId: fromAccountId,
        type: 'transfer',
        transferDirection: 'outgoing',
        amount,
        date: transferDate,
        description: `Transfer to ${toAccount.name}: ${description}`,
        reference: reference || '',
        transferId: transfer._id,
        createdBy: userId,
        status: 'active',
      });

      // 3. Create incoming movement on destination account
      const incomingTx = new Transaction({
        accountId: toAccountId,
        type: 'transfer',
        transferDirection: 'incoming',
        amount,
        date: transferDate,
        description: `Transfer from ${fromAccount.name}: ${description}`,
        reference: reference || '',
        transferId: transfer._id,
        createdBy: userId,
        status: 'active',
      });

      await outgoingTx.save(opts);
      await incomingTx.save(opts);

      transfer.outgoingTransactionId = outgoingTx._id;
      transfer.incomingTransactionId = incomingTx._id;
      await transfer.save(opts);

      if (session) {
        await session.commitTransaction();
      }

      const populatedTransfer = await Transfer.findById(transfer._id)
        .populate('fromAccountId', 'name bankName currency')
        .populate('toAccountId', 'name bankName currency')
        .populate('createdBy', 'fullName username');

      return populatedTransfer;
    } catch (error) {
      if (session) {
        await session.abortTransaction();
      }
      throw error;
    } finally {
      if (session) {
        session.endSession();
      }
    }
  },

  /**
   * Update transfer details atomically
   */
  updateTransfer: async ({ id, amount, date, description, reference, userId }) => {
    const transfer = await Transfer.findById(id);
    if (!transfer) {
      throw ApiError.notFound('Transfer not found');
    }

    if (transfer.status === 'voided') {
      throw ApiError.badRequest('Voided transfers cannot be edited');
    }

    const isReplicaSet = mongoose.connection.client?.topology?.description?.type === 'ReplicaSetWithPrimary';
    let session = null;
    if (isReplicaSet) {
      try {
        session = await mongoose.startSession();
        session.startTransaction();
      } catch (e) {
        session = null;
      }
    }

    try {
      const opts = session ? { session } : {};
      const newDate = date ? new Date(date) : transfer.date;
      const newAmount = amount !== undefined ? amount : transfer.amount;

      if (amount !== undefined) transfer.amount = newAmount;
      if (date) transfer.date = newDate;
      if (description) transfer.description = description;
      if (reference !== undefined) transfer.reference = reference;
      transfer.updatedBy = userId;

      await transfer.save(opts);

      // Update both linked transactions
      const txUpdates = {
        amount: newAmount,
        date: newDate,
        updatedBy: userId,
      };
      if (reference !== undefined) txUpdates.reference = reference;

      await Promise.all([
        Transaction.findByIdAndUpdate(transfer.outgoingTransactionId, txUpdates, opts),
        Transaction.findByIdAndUpdate(transfer.incomingTransactionId, txUpdates, opts),
      ]);

      if (session) {
        await session.commitTransaction();
      }

      const updated = await Transfer.findById(id)
        .populate('fromAccountId', 'name bankName currency')
        .populate('toAccountId', 'name bankName currency')
        .populate('updatedBy', 'fullName username');

      return updated;
    } catch (error) {
      if (session) {
        await session.abortTransaction();
      }
      throw error;
    } finally {
      if (session) {
        session.endSession();
      }
    }
  },

  /**
   * Void transfer atomically (both legs)
   */
  voidTransfer: async ({ id, voidReason, userId }) => {
    const transfer = await Transfer.findById(id);
    if (!transfer) {
      throw ApiError.notFound('Transfer not found');
    }

    if (transfer.status === 'voided') {
      throw ApiError.badRequest('Transfer is already voided');
    }

    const isReplicaSet = mongoose.connection.client?.topology?.description?.type === 'ReplicaSetWithPrimary';
    let session = null;
    if (isReplicaSet) {
      try {
        session = await mongoose.startSession();
        session.startTransaction();
      } catch (e) {
        session = null;
      }
    }

    try {
      const opts = session ? { session } : {};

      transfer.status = 'voided';
      transfer.voidReason = voidReason;
      transfer.updatedBy = userId;
      await transfer.save(opts);

      // Void both paired transactions
      const voidPayload = {
        status: 'voided',
        voidReason: `Transfer voided: ${voidReason}`,
        updatedBy: userId,
      };

      await Promise.all([
        Transaction.findByIdAndUpdate(transfer.outgoingTransactionId, voidPayload, opts),
        Transaction.findByIdAndUpdate(transfer.incomingTransactionId, voidPayload, opts),
      ]);

      if (session) {
        await session.commitTransaction();
      }

      return transfer;
    } catch (error) {
      if (session) {
        await session.abortTransaction();
      }
      throw error;
    } finally {
      if (session) {
        session.endSession();
      }
    }
  },
};
