import mongoose, { Schema, models } from 'mongoose';

const milkCollectionSchema = new Schema({
  collectionNumber: { type: String, unique: true, sparse: true },
  farmer: { type: Schema.Types.ObjectId, ref: 'Farmer', required: true },
  pricingType: { type: String, enum: ['fat_snf', 'fixed'], default: 'fat_snf' },
  collectionDate: { type: Date, default: Date.now },
  session: { type: String, enum: ['morning', 'evening'], default: 'morning' },
  fatPercentage: { type: Number, required: true },
  snf: Number,
  quantity: { type: Number, required: true },
  ratePerLiter: { type: Number, required: true },
  snfBonus: { type: Number, default: 0 },
  totalAmount: { type: Number, required: true },
  paymentMonth: { type: String, index: true },
  isPaid: { type: Boolean, default: false },
  paidAt: Date,
  notes: String,
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  tenantId: { type: Schema.Types.ObjectId, ref: 'User', index: true, default: null },
}, { timestamps: true });

milkCollectionSchema.index({ farmer: 1, collectionDate: -1 });

const MilkCollection = models.MilkCollection || mongoose.model('MilkCollection', milkCollectionSchema);
export default MilkCollection;
