import mongoose, { Schema, models } from 'mongoose';
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS, ORDER_CHANNEL } from '@/lib/constants';

const orderItemSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product' },
  name: String,
  sku: String,
  qty: { type: Number, required: true },
  unit: String,
  rate: Number,
  gstPercent: Number,
  amount: Number,
});

const orderSchema = new Schema({
  orderNumber: { type: String, unique: true, required: true },
  channel: { type: String, enum: Object.values(ORDER_CHANNEL), default: ORDER_CHANNEL.ONLINE, index: true },
  tenantId: { type: Schema.Types.ObjectId, ref: 'User', index: true, default: null },
  customer: { type: Schema.Types.ObjectId, ref: 'Customer', index: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  items: [orderItemSchema],
  subtotal: Number,
  gstAmount: Number,
  deliveryCharge: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  total: Number,
  paymentMethod: { type: String, enum: Object.values(PAYMENT_METHOD), default: PAYMENT_METHOD.COD },
  paymentStatus: { type: String, enum: Object.values(PAYMENT_STATUS), default: PAYMENT_STATUS.PENDING, index: true },
  razorpayOrderId: String,
  razorpayPaymentId: String,
  status: { type: String, enum: Object.values(ORDER_STATUS), default: ORDER_STATUS.PENDING, index: true },
  deliveryAddress: { street: String, city: String, pincode: String, lat: Number, lng: Number },
  deliveryDistanceKm: Number,
  /**
   * Proof-of-delivery code. The customer is told the six digits; the rider has
   * to type them back before the order can be marked Delivered.
   *
   * `code` is `select: false` and that is load-bearing. A rider can open every
   * order in the dashboard, so a plain code returned alongside the rest of the
   * document would let them close a delivery from the sofa — exactly what this
   * is meant to prevent. Mongoose therefore omits it from every query unless a
   * route asks for it by name, and only the customer's own order endpoint does.
   * Verification never needs it either: that path compares against `codeHash`.
   */
  deliveryOtp: {
    code: { type: String, select: false },
    codeHash: String,
    issuedAt: Date,
    expiresAt: Date,
    attempts: { type: Number, default: 0 },
    verifiedAt: Date,
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    lastSentAt: Date,
    sendCount: { type: Number, default: 0 },
    channels: [String],
  },
  invoice: { type: Schema.Types.ObjectId, ref: 'Invoice' },
  notes: String,
  trackingHistory: [{ status: String, note: String, at: { type: Date, default: Date.now } }],
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  isDeleted: { type: Boolean, default: false },
}, { timestamps: true });

orderSchema.index({ createdAt: -1 });
orderSchema.index({ status: 1, paymentStatus: 1 });

const Order = models.Order || mongoose.model('Order', orderSchema);
export default Order;
