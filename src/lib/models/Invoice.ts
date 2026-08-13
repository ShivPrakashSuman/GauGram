import mongoose, { Schema, models } from 'mongoose';

const itemSchema = new Schema({
  name: String,
  qty: Number,
  unit: String,
  rate: Number,
  rateWithGST: Number,
  amount: Number,
});

const invoiceSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  estimateNumber: { type: String, required: true },
  company: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
  customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
  gst: { includeGST: Boolean, gstRate: Number },
  items: [itemSchema],
  estimateDate: { type: Date, default: Date.now, index: true },
  validityDate: Date,
  subtotal: Number,
  gstAmount: Number,
  total: Number,
  notes: String,
  terms: { type: String, default: 'Thanks for doing business with us!' },
  status: {
    type: String,
    enum: ['Draft', 'Sent', 'Accepted', 'Pending', 'Rejected', 'Paid', 'Overdue', 'Cancelled'],
    default: 'Draft',
    index: true,
  },
  isDeleted: { type: Boolean, default: false },
}, { timestamps: true });

invoiceSchema.index({ userId: 1, estimateNumber: 1 }, { unique: true });

const Invoice = models.Invoice || mongoose.model('Invoice', invoiceSchema);
export default Invoice;
