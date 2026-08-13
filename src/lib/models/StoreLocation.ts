import mongoose, { Schema, models } from 'mongoose';
import { COLLECTIONS } from '@/lib/constants';

const storeLocationSchema = new Schema({
  name: { type: String, required: true },
  address: String,
  city: String,
  state: String,
  pincode: String,
  phone: String,
  email: String,
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
  isPrimary: { type: Boolean, default: false },
  openingHours: String,
  isActive: { type: Boolean, default: true, index: true },
  isDeleted: { type: Boolean, default: false },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

storeLocationSchema.index({ lat: 1, lng: 1 });

const StoreLocation = models.StoreLocation || mongoose.model('StoreLocation', storeLocationSchema, COLLECTIONS.LOCATIONS);
export default StoreLocation;
