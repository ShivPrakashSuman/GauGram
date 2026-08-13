import mongoose, { Schema, models } from 'mongoose';

const customerSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User' },
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  name: { type: String, required: true },
  email: { type: String, trim: true, lowercase: true },
  phone: { type: String, required: true },
  address: String,
  city: String,
  gst: String,
  lat: Number,
  lng: Number,
  totalOrders: { type: Number, default: 0 },
  totalSpent: { type: Number, default: 0 },
  avatar: { url: String, fileId: String },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  tenantId: { type: Schema.Types.ObjectId, ref: 'User', index: true, default: null },
}, { timestamps: true });

customerSchema.index({ phone: 1 });

const Customer = models.Customer || mongoose.model('Customer', customerSchema);
export default Customer;
