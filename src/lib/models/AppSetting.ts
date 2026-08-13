import mongoose, { Schema, models } from 'mongoose';
import { COLLECTIONS } from '@/lib/constants';

const appSettingSchema = new Schema({
  key: { type: String, unique: true, required: true },
  value: Schema.Types.Mixed,
  group: { type: String, default: 'general', index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  type: { type: String, enum: ['global', 'admin'], default: 'global' },
}, { timestamps: true });

const AppSetting = models.AppSetting || mongoose.model('AppSetting', appSettingSchema, COLLECTIONS.SETTINGS);
export default AppSetting;
