import mongoose, { Schema, models } from 'mongoose';
import { PRODUCT_TYPE } from '@/lib/constants';

const productSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User' },
  tenantId: { type: Schema.Types.ObjectId, ref: 'User', index: true, default: null },
  sku: { type: String, unique: true, sparse: true, trim: true },
  name: { type: String, required: true, trim: true },
  slug: String,
  category: { type: Schema.Types.ObjectId, ref: 'Category', index: true },
  categoryName: String,
  productType: { type: String, enum: Object.values(PRODUCT_TYPE), default: PRODUCT_TYPE.BAKERY, index: true },
  hsnCode: String,
  unit: { type: String, enum: ['PCS', 'KG', 'LTR', 'BOX', 'MTR'], default: 'PCS' },
  costPrice: { type: Number, default: 0, min: 0 },
  sellingPrice: { type: Number, required: true, min: 0 },
  mrp: Number,
  gstPercent: { type: Number, default: 0, enum: [0, 5, 12, 18, 28] },
  discountPercent: { type: Number, default: 0, min: 0, max: 100 },
  stockQty: { type: Number, default: 0, min: 0, index: true },
  lowStockAlert: { type: Number, default: 5 },
  images: [{ url: String, fileId: String }],
  description: String,
  barcode: { type: String, unique: true, sparse: true },
  isFeatured: { type: Boolean, default: false, index: true },
  status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
  isDeleted: { type: Boolean, default: false },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

productSchema.index({ name: 'text', description: 'text' });
productSchema.index({ status: 1, productType: 1, isFeatured: 1 });

const Product = models.Product || mongoose.model('Product', productSchema);
export default Product;
