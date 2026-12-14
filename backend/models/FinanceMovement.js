const mongoose = require('mongoose');

const financeMovementSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['company_withdrawal', 'vendor_payout', 'refund'],
    required: true,
  },
  beneficiaryId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  beneficiaryName: { type: String, required: true, trim: true, maxlength: 120 },
  amount: { type: Number, required: true, min: 1 },
  method: { type: String, enum: ['mpesa', 'bank', 'other'], required: true },
  externalReference: { type: String, required: true, trim: true, maxlength: 100 },
  transactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction' },
  paidAt: { type: Date, required: true },
  notes: { type: String, trim: true, maxlength: 500, default: '' },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

financeMovementSchema.index({ externalReference: 1 }, { unique: true });
financeMovementSchema.index({ paidAt: -1 });
financeMovementSchema.index({ type: 1, paidAt: -1 });

module.exports = mongoose.model('FinanceMovement', financeMovementSchema);
