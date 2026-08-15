import mongoose, { Schema, models } from 'mongoose';

/**
 * A product rating left by a customer after the order carrying that product was
 * delivered.
 *
 * `order` is required and part of the unique index on purpose: a review has to
 * be traceable to a real purchase, which is what stops the catalogue from
 * filling up with ratings from people who never bought anything. One review per
 * product per order — buy the same milk twice and you get to rate it twice,
 * which is fair, but a single order cannot be used to pile on.
 */
const reviewSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  order: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  customer: { type: Schema.Types.ObjectId, ref: 'Customer' },
  name: { type: String, required: true, trim: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, trim: true, maxlength: 2000 },
  // Reviews go live immediately; the flag exists so the dashboard can hide one
  // without deleting the customer's record of having reviewed.
  isApproved: { type: Boolean, default: true, index: true },
}, { timestamps: true });

reviewSchema.index({ product: 1, order: 1, user: 1 }, { unique: true });
reviewSchema.index({ product: 1, isApproved: 1, createdAt: -1 });

const Review = models.Review || mongoose.model('Review', reviewSchema);
export default Review;
