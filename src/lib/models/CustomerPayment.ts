import mongoose, { Schema, models } from 'mongoose';

const allocationSchema = new Schema(
  {
    monthKey: { type: String, required: true },
    amount: { type: Number, required: true },
  },
  { _id: false }
);

/**
 * Money received against a customer's khata.
 *
 * A payment is not tied to a single month: someone can clear two months at once,
 * or pay part of an old balance. `allocations` records how it was split, which
 * is what lets last month read as settled while this month still shows a due —
 * without it, ₹500 handed over in September to clear August credited September
 * and left August looking unpaid for ever. `amount` stays the real sum received,
 * so the overall balance can never drift from the payment history.
 */
const customerPaymentSchema = new Schema(
  {
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    paidAt: { type: Date, default: Date.now, index: true },
    /** Legacy single-month hint, still honoured for rows written before allocations. */
    monthKey: { type: String, index: true },
    allocations: { type: [allocationSchema], default: [] },
    method: {
      type: String,
      enum: ['cash', 'upi', 'bank', 'card', 'online'],
      default: 'cash',
    },
    /** Cheque number, UPI reference, gateway payment id. */
    reference: String,
    /**
     * The gateway order this row is waiting on.
     *
     * Verification is what binds a signature to a payment. Without this stored,
     * `/api/customer-payments/verify` had nothing to match the signed
     * `razorpay_order_id` against and accepted any valid signature for any
     * `paymentId` — so one real ₹1 payment could settle someone else's khata.
     */
    razorpayOrderId: { type: String, index: true },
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
