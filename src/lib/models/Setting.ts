import mongoose, { Schema, models } from 'mongoose';

const settingSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  type: { type: String, enum: ['global', 'admin'], default: 'admin' },
  twilioSid: String,
  twilioAuth: String,
  twilioNumber: String,
  emailUser: String,
  emailPass: String,
}, { timestamps: true });

const Setting = models.Setting || mongoose.model('Setting', settingSchema);
export default Setting;
