import mongoose from 'mongoose';

const transferSchema = new mongoose.Schema(
  {
    fromAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BankAccount',
      required: [true, 'Source bank account is required'],
      index: true,
    },
    toAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BankAccount',
      required: [true, 'Destination bank account is required'],
      index: true,
    },
    amount: {
      type: Number,
      required: [true, 'Transfer amount is required'],
      validate: {
        validator: function (v) {
          return Number.isInteger(v) && v > 0;
        },
        message: 'Amount must be an integer millimes value greater than 0',
      },
    },
    date: {
      type: Date,
      required: [true, 'Transfer date is required'],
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
    outgoingTransactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction',
    },
    incomingTransactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction',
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

transferSchema.virtual('amountTnd').get(function () {
  return this.amount != null ? (this.amount / 1000).toFixed(3) : '0.000';
});

export const Transfer = mongoose.model('Transfer', transferSchema);
