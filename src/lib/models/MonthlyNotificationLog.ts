import mongoose, { Schema, models } from 'mongoose';

const monthlyNotificationLogSchema = new Schema(
  {
    recipientType: {
      type: String,
      enum: ['customer', 'farmer', 'employee'],
      required: true,
      index: true
    },
    recipientId: { type: Schema.Types.ObjectId, required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    channel: { type: String, enum: ['email', 'whatsapp', 'in_app'], required: true },
    monthKey: { type: String, required: true, index: true },
    messageType: {
      type: String,
      enum: ['payment_reminder', 'milk_summary', 'salary', 'billing'],
      default: 'payment_reminder'
    },
    status: {
      type: String,
      enum: ['pending', 'sent', 'failed'],
      default: 'pending',
      index: true
    },
    message: String,
    error: String,
    sentAt: Date,
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

monthlyNotificationLogSchema.index({ recipientType: 1, recipientId: 1, monthKey: 1, channel: 1 });

const MonthlyNotificationLog = models.MonthlyNotificationLog || mongoose.model('MonthlyNotificationLog', monthlyNotificationLogSchema);
export default MonthlyNotificationLog;
