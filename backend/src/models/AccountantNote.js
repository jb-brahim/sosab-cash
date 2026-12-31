import mongoose from 'mongoose';

const accountantNoteSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Le titre est obligatoire'],
      trim: true,
      maxlength: [140, 'Le titre ne peut pas dépasser 140 caractères'],
    },
    content: {
      type: String,
      required: [true, 'Le message est obligatoire'],
      trim: true,
      maxlength: [3000, 'Le message ne peut pas dépasser 3000 caractères'],
    },
    tag: {
      type: String,
      enum: ['rapport', 'urgent', 'rappel', 'info'],
      default: 'info',
      index: true,
    },
    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BankAccount',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isReadByBoss: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

accountantNoteSchema.index({ createdAt: -1 });

export const AccountantNote = mongoose.model('AccountantNote', accountantNoteSchema);
