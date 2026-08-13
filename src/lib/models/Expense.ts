import mongoose, { Schema, models } from 'mongoose';

const expenseSchema = new Schema({
  title: { type: String, required: true },
  category: {
    type: String,
    enum: ['utilities', 'salary', 'packaging', 'delivery', 'raw_material', 'transport', 'maintenance', 'marketing', 'other'],
    default: 'other',
    index: true,
  },
  amount: { type: Number, required: true },
  expenseDate: { type: Date, default: Date.now, index: true },
  paymentMode: { type: String, enum: ['cash', 'upi', 'bank', 'card'], default: 'cash' },
  reference: String,
  notes: String,
  isDeleted: { type: Boolean, default: false },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  tenantId: { type: Schema.Types.ObjectId, ref: 'User', index: true, default: null },
}, { timestamps: true });

const Expense = models.Expense || mongoose.model('Expense', expenseSchema);
export default Expense;
