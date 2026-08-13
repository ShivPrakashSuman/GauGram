import mongoose, { Schema, models } from 'mongoose';
import { CMS_SECTIONS } from '@/lib/constants';

const cmsSettingSchema = new Schema({
  section: { type: String, enum: CMS_SECTIONS, required: true, unique: true },
  data: { type: Schema.Types.Mixed, default: {} },
  isActive: { type: Boolean, default: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

const CmsSetting = models.CmsSetting || mongoose.model('CmsSetting', cmsSettingSchema);
export default CmsSetting;
