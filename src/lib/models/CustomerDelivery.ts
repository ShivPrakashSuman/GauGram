import mongoose, { Schema, models } from 'mongoose';

/**
 * One entry in a customer's monthly khata — what they took on a given day.
 *
 * Separate from `Order`: an order is a one-off sale paid at checkout, while this
 * is goods handed over on account and settled at the end of the month. The rate
 * is stored per row so a later price change never rewrites what was already
 * delivered.
 */
const lineSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product' },
    name: { type: String, required: true },
    qty: { type: Number, required: true, min: 0 },
    unit: { type: String, default: 'LTR' },
    rate: { type: Number, required: true, min: 0 },
    amount: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const customerDeliverySchema = new Schema(
  {
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    /** Set when the entry came from a counter sale, so the two can be traced. */
    order: { type: Schema.Types.ObjectId, ref: 'Order' },
    deliveryDate: { type: Date, default: Date.now, index: true },
    items: { type: [lineSchema], default: [] },
    totalAmount: { type: Number, required: true, min: 0 },
    /** "YYYY-MM" — the month this entry is billed in. */
    monthKey: { type: String, required: true, index: true },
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

customerDeliverySchema.index({ customer: 1, monthKey: 1 });
customerDeliverySchema.index({ customer: 1, deliveryDate: -1 });

const CustomerDelivery =
  models.CustomerDelivery || mongoose.model('CustomerDelivery', customerDeliverySchema);
export default CustomerDelivery;
