import mongoose, { Schema, models } from 'mongoose';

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

const OrderItem = models.OrderItem || mongoose.model('OrderItem', orderItemSchema);
export default OrderItem;
