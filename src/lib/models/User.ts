import mongoose, { Schema, models } from 'mongoose';
import { ROLES } from '@/lib/constants';

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
  // better-auth writes signups into this same collection and has no phone to
  // supply, so the unique index must be sparse — otherwise the second such
  // signup collides on a null phone. Same reasoning for password: credentials
  // live in the `account` collection now.
  phone: { type: String, unique: true, sparse: true },
  password: { type: String, select: false },
  role: { type: String, enum: Object.values(ROLES), default: ROLES.CUSTOMER, index: true },
  tenantId: { type: Schema.Types.ObjectId, ref: 'User', index: true, default: null },
  avatar: String,
  address: { street: String, city: String, state: String, pincode: String, lat: Number, lng: Number },
  isActive: { type: Boolean, default: true },
  resetPasswordToken: String,
  resetPasswordExpire: Date,
  isDeleted: { type: Boolean, default: false },
}, { timestamps: true });

userSchema.index({ role: 1, isActive: 1 });

const User = models.User || mongoose.model('User', userSchema);
export default User;
