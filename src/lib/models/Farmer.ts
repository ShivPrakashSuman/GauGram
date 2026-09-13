import mongoose, { Schema, models } from 'mongoose';

const farmerSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  farmerCode: { type: String, trim: true },
  name: { type: String, required: true },
  phone: { type: String, required: true, index: true },
  email: { type: String, lowercase: true, trim: true },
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

// Unique only among farmers that actually carry a code. A plain `sparse` index
// still indexes an explicit `null`, and the index living on this collection was
// built without either option — see scripts/fix-code-indexes.mjs.
farmerSchema.index(
  { farmerCode: 1 },
  { unique: true, partialFilterExpression: { farmerCode: { $type: 'string' } } }
);

const Farmer = models.Farmer || mongoose.model('Farmer', farmerSchema);
export default Farmer;
