import mongoose, { Schema, models } from 'mongoose';

/**
 * Money received against a customer's khata.
 *
 * A payment is not tied to a single month: someone can clear two months at once,
 * or pay part of an old balance. `monthKey` records which month it was *meant*
 * for when known, but the outstanding balance is always computed from the sum of
 * deliveries minus the sum of successful payments.
 */
const customerPaymentSchema = new Schema(
  {
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    paidAt: { type: Date, default: Date.now, index: true },
    monthKey: { type: String, index: true },
    method: {
      type: String,
      enum: ['cash', 'upi', 'bank', 'card', 'online'],
      default: 'cash',
    },
    /** Cheque number, UPI reference, gateway payment id. */
    reference: String,
    /**
     * Online payments start as `pending` and only count towards the balance once
     * the gateway confirms them; anything an admin records by hand is `success`.
     */
    status: {
      type: String,
      enum: ['pending', 'success', 'failed'],
      default: 'success',
      index: true,
    },
    /** True when the customer paid themselves rather than an admin recording it. */
    selfPaid: { type: Boolean, default: false },
    /**
     * Set when an admin clears a settled month. Archived rows drop out of the
     * live balance but stay queryable, so a customer can still be shown what
     * they paid last year.
     */
    archivedAt: { type: Date, default: null, index: true },
    notes: String,
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

customerPaymentSchema.index({ customer: 1, paidAt: -1 });

const CustomerPayment =
  models.CustomerPayment || mongoose.model('CustomerPayment', customerPaymentSchema);
export default CustomerPayment;
