import mongoose, { Schema, models } from 'mongoose';

const farmerSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  farmerCode: { type: String, unique: true, sparse: true },
  name: { type: String, required: true },
  phone: { type: String, required: true, index: true },
  email: String,
  address: String,
  village: String,
  bankAccount: String,
  ifsc: String,
  defaultFatRate: { type: Number, default: 45 },
  totalMilkCollected: { type: Number, default: 0 },
  totalPaid: { type: Number, default: 0 },
  balance: { type: Number, default: 0 },
  avatar: { url: String, fileId: String },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  isDeleted: { type: Boolean, default: false },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  tenantId: { type: Schema.Types.ObjectId, ref: 'User', index: true, default: null },
}, { timestamps: true });

const Farmer = models.Farmer || mongoose.model('Farmer', farmerSchema);
export default Farmer;
