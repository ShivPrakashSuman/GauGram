import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Customer, Review } from '@/lib/models';
import { ok, fail, getUser } from '@/lib/api-crud';
import { emptySummary, findEligibleOrder, ratingSummary } from '@/lib/reviews';

/** Public: the star summary plus the latest reviews for one product. */
export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) {
      return ok({ items: [], summary: emptySummary(), canReview: false });
    }

    const [items, summary] = await Promise.all([
      Review.find({ product: id, isApproved: { $ne: false } })
        .sort({ createdAt: -1 })
        .limit(50)
        .select('name rating comment createdAt')
        .lean(),
      ratingSummary(id),
    ]);

    // Whether *this* viewer may add one. Signed-out visitors simply get false,
    // which is what hides the form rather than showing one that would 403.
    let canReview = false;
    let eligibleOrderId: string | null = null;
    const user = await getUser(request).catch(() => null);
    if (user) {
      const orderId = await findEligibleOrder(user.id, id);
      canReview = Boolean(orderId);
      eligibleOrderId = orderId ? orderId.toString() : null;
    }

    return ok({ items, summary, canReview, eligibleOrderId }, 'Reviews fetched');
  } catch (error: any) {
    return fail(error.message);
  }
}

/** Customers only, and only for a product they actually received. */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Product not found', 404);

    const user = await getUser(request);
    if (!user) return fail('Please sign in to leave a review', 401);

    const body = await request.json();
    const rating = Math.round(Number(body.rating));
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return fail('Rating must be between 1 and 5', 400);
    }
    const comment = String(body.comment ?? '').trim().slice(0, 2000);

    const orderId = await findEligibleOrder(user.id, id, body.orderId);
    if (!orderId) {
      return fail('You can review a product once it has been delivered to you', 403);
    }

    const customer = await Customer.findOne({ user: user.id }, { _id: 1 }).lean();

    const review = await Review.create({
      product: id,
      order: orderId,
      user: user.id,
      customer: (customer as { _id?: unknown } | null)?._id,
      // Falls back to the account name so a review always carries an author.
      name: String(body.name ?? '').trim() || user.name || 'Customer',
      rating,
      comment: comment || undefined,
    });

    return ok({ review, summary: await ratingSummary(id) }, 'Thanks for your review!');
  } catch (error: any) {
    // The unique index is the last line of defence against a double submit.
    if (error?.code === 11000) return fail('You have already reviewed this product for that order', 409);
    return fail(error.message, 400);
  }
}
