import mongoose, { Schema, models } from 'mongoose';

/**
 * Money handed to a farmer.
 *
 * A farmer takes money whenever they need it, so a payment is not tied to one
 * month: ₹2000 handed over in September can clear August's dues and leave the
 * rest against September. `allocations` records that split, which is what makes
 * "previous month" and "this month" answerable separately; `amount` stays the
 * real sum that left the cash box, so the overall balance can never drift from
 * the payment history.
 */
const allocationSchema = new Schema(
  {
    monthKey: { type: String, required: true },
    amount: { type: Number, required: true },
  },
  { _id: false }
);

const farmerPaymentSchema = new Schema(
  {
    farmer: { type: Schema.Types.ObjectId, ref: 'Farmer', required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    paidAt: { type: Date, default: Date.now, index: true },
    method: {
      type: String,
      enum: ['cash', 'upi', 'bank', 'adjustment'],
      default: 'cash',
    },
    /** Cheque number, UPI reference — whatever proves the handover. */
    reference: String,
    notes: String,
    allocations: { type: [allocationSchema], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    tenantId: { type: Schema.Types.ObjectId, ref: 'User', index: true, default: null },
  },
  { timestamps: true }
);

farmerPaymentSchema.index({ farmer: 1, paidAt: -1 });

const FarmerPayment = models.FarmerPayment || mongoose.model('FarmerPayment', farmerPaymentSchema);
export default FarmerPayment;
