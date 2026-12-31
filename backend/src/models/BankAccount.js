import mongoose from 'mongoose';

const bankAccountSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Bank account name is required'],
      trim: true,
      unique: true,
    },
    bankName: {
      type: String,
      trim: true,
      default: '',
    },
    accountNumber: {
      type: String,
      trim: true,
      default: '',
    },
    currency: {
      type: String,
      default: 'TND',
      uppercase: true,
    },
    // Stored as integer millimes
    initialBalance: {
      type: Number,
      required: [true, 'Initial balance is required'],
      validate: {
        validator: Number.isInteger,
        message: '{VALUE} is not an integer millimes amount',
      },
      default: 0,
    },
    initialBalanceDate: {
      type: Date,
      required: [true, 'Initial balance date is required'],
      default: () => new Date('2026-01-01T00:00:00.000Z'),
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export const BankAccount = mongoose.model('BankAccount', bankAccountSchema);
