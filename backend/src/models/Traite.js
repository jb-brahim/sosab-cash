import mongoose from 'mongoose';

const traiteSchema = new mongoose.Schema(
  {
    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BankAccount',
      required: [true, 'Le compte bancaire est obligatoire'],
      index: true,
    },
    direction: {
      type: String,
      required: [true, 'Le type de traite est obligatoire'],
      enum: {
        values: ['payable', 'receivable'],
        message: '{VALUE} is not a valid traite direction',
      },
      index: true,
    },
    partyName: {
      type: String,
      required: [true, 'Le nom du tiers (client ou fournisseur) est obligatoire'],
      trim: true,
      maxlength: [160, 'Le nom ne peut pas dépasser 160 caractères'],
    },
    // Stored strictly in integer millimes > 0
    amount: {
      type: Number,
      required: [true, 'Le montant est obligatoire'],
      validate: {
        validator: function (v) {
          return Number.isInteger(v) && v > 0;
        },
        message: 'Amount must be an integer millimes value greater than 0',
      },
    },
    dueDate: {
      type: Date,
      required: [true, "La date d'échéance est obligatoire"],
      index: true,
    },
    issueDate: {
      type: Date,
      default: Date.now,
    },
    traiteNumber: {
      type: String,
      trim: true,
      default: '',
      maxlength: [80, 'Le numéro ne peut pas dépasser 80 caractères'],
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'cancelled'],
      default: 'pending',
      index: true,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [600, 'Les notes ne peuvent pas dépasser 600 caractères'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

traiteSchema.index({ status: 1, dueDate: 1 });

export const Traite = mongoose.model('Traite', traiteSchema);
