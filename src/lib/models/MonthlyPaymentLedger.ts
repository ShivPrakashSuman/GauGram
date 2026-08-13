import mongoose, { Schema, models } from 'mongoose';

const monthlyPaymentLedgerSchema = new Schema(
  {
    entityType: {
      type: String,
      enum: ['customer', 'farmer', 'employee'],
      required: true,
      index: true
    },
    entityId: { type: Schema.Types.ObjectId, required: true, index: true },
    monthKey: { type: String, required: true, index: true },
    totalAmount: { type: Number, default: 0 },
    paidAmount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['unpaid', 'partial', 'paid'],
      default: 'unpaid',
      index: true
    },
    paidAt: Date,
    notes: String,
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

monthlyPaymentLedgerSchema.index({ entityType: 1, entityId: 1, monthKey: 1 }, { unique: true });

const MonthlyPaymentLedger = models.MonthlyPaymentLedger || mongoose.model('MonthlyPaymentLedger', monthlyPaymentLedgerSchema);
export default MonthlyPaymentLedger;
