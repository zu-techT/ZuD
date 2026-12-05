const mongoose = require('mongoose');

const OfflinePaymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    plan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Plan',
      required: true,
    },
    method: {
      type: String,
      required: true,
      default: 'manual',
    },
    methodName: {
      type: String,
      default: '',
    },
    methodLogo: {
      type: String,
      default: '',
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: 'USD',
    },
    senderName: {
      type: String,
      default: '',
    },
    transactionRef: {
      type: String,
      default: '',
      trim: true,
    },
    receiptUrl: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    adminNotes: {
      type: String,
      default: '',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

OfflinePaymentSchema.index({ status: 1, createdAt: -1 });
OfflinePaymentSchema.index({ user: 1 });

module.exports = mongoose.model('OfflinePayment', OfflinePaymentSchema);
