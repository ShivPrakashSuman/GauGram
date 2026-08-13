import mongoose, { Schema, models } from 'mongoose';
import { NOTIFICATION_TYPE } from '@/lib/constants';

const notificationSchema = new Schema({
  type: { type: String, enum: Object.values(NOTIFICATION_TYPE), required: true },
  title: { type: String, required: true },
  message: String,
  data: Schema.Types.Mixed,
  recipient: { type: Schema.Types.ObjectId, ref: 'User' },
  tenantId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  isRead: { type: Boolean, default: false },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
}, { timestamps: true });

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ tenantId: 1, isRead: 1, createdAt: -1 });

const Notification = models.Notification || mongoose.model('Notification', notificationSchema);
export default Notification;
