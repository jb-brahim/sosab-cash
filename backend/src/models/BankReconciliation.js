import mongoose from 'mongoose';

const bankReconciliationSchema = new mongoose.Schema(
  {
    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BankAccount',
      required: [true, 'Bank account is required'],
      index: true,
    },
    month: {
      type: Number,
      required: [true, 'Month is required'],
      min: [1, 'Month must be between 1 and 12'],
      max: [12, 'Month must be between 1 and 12'],
      index: true,
    },
    year: {
      type: Number,
      required: [true, 'Year is required'],
      min: [2000, 'Year must be valid'],
      index: true,
    },
    openingStatementBalance: {
      type: Number,
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Opening statement balance must be integer millimes',
      },
    },
    closingStatementBalance: {
      type: Number,
      required: [true, 'Closing statement balance is required'],
      validate: {
        validator: Number.isInteger,
        message: 'Closing statement balance must be integer millimes',
      },
    },
    calculatedClosingBalance: {
      type: Number,
      required: [true, 'Calculated closing balance is required'],
      validate: {
        validator: Number.isInteger,
        message: 'Calculated closing balance must be integer millimes',
      },
    },
    difference: {
      type: Number,
      required: [true, 'Difference is required'],
      validate: {
        validator: Number.isInteger,
        message: 'Difference must be integer millimes',
      },
    },
    status: {
      type: String,
      enum: ['matched', 'unmatched', 'pending'],
      default: 'pending',
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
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
  }
);

// One reconciliation record per account per month/year
bankReconciliationSchema.index({ accountId: 1, year: 1, month: 1 }, { unique: true });

export const BankReconciliation = mongoose.model('BankReconciliation', bankReconciliationSchema);
