import mongoose, { Schema, models } from 'mongoose';
import { PRODUCT_TYPE } from '@/lib/constants';

const categorySchema = new Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, unique: true },
  description: String,
  image: String,
  productType: { type: String, enum: Object.values(PRODUCT_TYPE), default: PRODUCT_TYPE.BOTH },
  parent: { type: Schema.Types.ObjectId, ref: 'Category', default: null },
  sortOrder: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  tenantId: { type: Schema.Types.ObjectId, ref: 'User', index: true, default: null },
}, { timestamps: true });

const Category = models.Category || mongoose.model('Category', categorySchema);
export default Category;
