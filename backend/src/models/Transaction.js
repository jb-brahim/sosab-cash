import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BankAccount',
      required: [true, 'Bank account ID is required'],
      index: true,
    },
    type: {
      type: String,
      required: [true, 'Transaction type is required'],
      enum: {
        values: ['income', 'expense', 'transfer'],
        message: '{VALUE} is not a valid transaction type',
      },
      index: true,
    },
    // Stored as integer millimes strictly > 0
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      validate: {
        validator: function (v) {
          return Number.isInteger(v) && v > 0;
        },
        message: 'Amount must be an integer millimes value greater than 0',
      },
    },
    date: {
      type: Date,
      required: [true, 'Transaction date is required'],
      index: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: function () {
        // Category is required for income and expense, optional for internal transfers
        return this.type !== 'transfer';
      },
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    reference: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    transferId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transfer',
      default: null,
      index: true,
    },
    transferDirection: {
      type: String,
      enum: ['incoming', 'outgoing', null],
      default: null,
    },
    status: {
      type: String,
      enum: ['active', 'voided'],
      default: 'active',
      index: true,
    },
    voidReason: {
      type: String,
      trim: true,
      required: function () {
        return this.status === 'voided';
      },
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for formatted TND display
transactionSchema.virtual('amountTnd').get(function () {
  return this.amount != null ? (this.amount / 1000).toFixed(3) : '0.000';
});

transactionSchema.index({ accountId: 1, date: 1, status: 1 });
transactionSchema.index({ description: 'text', reference: 'text' });

export const Transaction = mongoose.model('Transaction', transactionSchema);
