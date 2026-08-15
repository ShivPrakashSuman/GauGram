import mongoose from 'mongoose';
import { Order, Review } from '@/lib/models';
import { ORDER_STATUS } from '@/lib/constants';

export interface RatingSummary {
  average: number;
  count: number;
  /** Number of reviews at each star value, 1 → 5. */
  breakdown: Record<1 | 2 | 3 | 4 | 5, number>;
}

const EMPTY_BREAKDOWN = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as RatingSummary['breakdown'];

export function emptySummary(): RatingSummary {
  return { average: 0, count: 0, breakdown: { ...EMPTY_BREAKDOWN } };
}

/** Star average + histogram for one product. */
export async function ratingSummary(productId: string): Promise<RatingSummary> {
  const rows = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(productId), isApproved: { $ne: false } } },
    { $group: { _id: '$rating', n: { $sum: 1 } } },
  ]);

  const summary = emptySummary();
  let total = 0;
  for (const row of rows as { _id: number; n: number }[]) {
    const star = Math.min(5, Math.max(1, Math.round(row._id))) as 1 | 2 | 3 | 4 | 5;
    summary.breakdown[star] += row.n;
    summary.count += row.n;
    total += star * row.n;
  }
  // One decimal is all the precision a star row can actually show.
  summary.average = summary.count ? Math.round((total / summary.count) * 10) / 10 : 0;
  return summary;
}

/** Averages for a list of products in one query, for the shop grid. */
export async function ratingSummaries(productIds: string[]): Promise<Record<string, { average: number; count: number }>> {
  const ids = productIds.filter((id) => mongoose.isValidObjectId(id)).map((id) => new mongoose.Types.ObjectId(id));
  if (!ids.length) return {};

  const rows = await Review.aggregate([
    { $match: { product: { $in: ids }, isApproved: { $ne: false } } },
    { $group: { _id: '$product', average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  const out: Record<string, { average: number; count: number }> = {};
  for (const r of rows as { _id: mongoose.Types.ObjectId; average: number; count: number }[]) {
    out[r._id.toString()] = { average: Math.round(r.average * 10) / 10, count: r.count };
  }
  return out;
}

export interface ReviewableItem {
  orderId: string;
  orderNumber: string;
  deliveredAt?: string;
  productId: string;
  name: string;
  image?: string;
  /** The review already left for this order line, when there is one. */
  review?: { _id: string; rating: number; comment?: string; createdAt?: string };
}

/**
 * Everything the signed-in customer is entitled to rate: one entry per product
 * per delivered order, with the existing review attached when they have already
 * left one.
 *
 * Ratings are deliberately gated on delivery rather than on placing the order —
 * "order receive hone ke baad" — so nobody can rate a box that never arrived.
 */
export async function reviewableItems(userId: string, orderId?: string): Promise<ReviewableItem[]> {
  const filter: Record<string, unknown> = {
    user: userId,
    status: ORDER_STATUS.DELIVERED,
    isDeleted: { $ne: true },
  };
  if (orderId && mongoose.isValidObjectId(orderId)) filter._id = orderId;

  const orders = await Order.find(filter)
    .sort({ updatedAt: -1 })
    .limit(orderId ? 1 : 20)
    .populate('items.product', 'name images')
    .lean();

  type LeanOrder = {
    _id: mongoose.Types.ObjectId;
    orderNumber: string;
    updatedAt?: Date;
    trackingHistory?: { status: string; at?: Date }[];
    items?: { name?: string; product?: { _id: mongoose.Types.ObjectId; name?: string; images?: { url?: string }[] } | mongoose.Types.ObjectId }[];
  };

  const existing = await Review.find({
    user: userId,
    order: { $in: (orders as LeanOrder[]).map((o) => o._id) },
  }).lean();

  const byKey = new Map<string, (typeof existing)[number]>();
  for (const r of existing as { _id: mongoose.Types.ObjectId; order: mongoose.Types.ObjectId; product: mongoose.Types.ObjectId; rating: number; comment?: string; createdAt?: Date }[]) {
    byKey.set(`${r.order.toString()}:${r.product.toString()}`, r as never);
  }

  const out: ReviewableItem[] = [];
  for (const order of orders as LeanOrder[]) {
    const deliveredAt =
      order.trackingHistory?.find((t) => t.status === ORDER_STATUS.DELIVERED)?.at ?? order.updatedAt;
    // A single order can list the same product twice; it still gets one review.
    const seen = new Set<string>();

    for (const item of order.items ?? []) {
      const product = item.product as { _id?: mongoose.Types.ObjectId; name?: string; images?: { url?: string }[] } | undefined;
      const productId = product?._id?.toString();
      // Products deleted from the catalogue since the order lose their populate.
      if (!productId || seen.has(productId)) continue;
      seen.add(productId);

      const found = byKey.get(`${order._id.toString()}:${productId}`) as
        | { _id: mongoose.Types.ObjectId; rating: number; comment?: string; createdAt?: Date }
        | undefined;

      out.push({
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
        deliveredAt: deliveredAt ? new Date(deliveredAt).toISOString() : undefined,
        productId,
        name: product?.name || item.name || 'Product',
        image: product?.images?.[0]?.url,
        review: found
          ? {
              _id: found._id.toString(),
              rating: found.rating,
              comment: found.comment,
              createdAt: found.createdAt ? new Date(found.createdAt).toISOString() : undefined,
            }
          : undefined,
      });
    }
  }

  return out;
}

/**
 * The delivered order that entitles this user to review this product, or null.
 * Prefers an order they have not already reviewed so a second purchase unlocks
 * a second review instead of colliding with the first.
 */
export async function findEligibleOrder(userId: string, productId: string, preferredOrderId?: string) {
  const base: Record<string, unknown> = {
    user: userId,
    status: ORDER_STATUS.DELIVERED,
    isDeleted: { $ne: true },
    'items.product': productId,
  };

  if (preferredOrderId && mongoose.isValidObjectId(preferredOrderId)) {
    const chosen = await Order.findOne({ ...base, _id: preferredOrderId }, { _id: 1 }).lean();
    return (chosen as { _id?: mongoose.Types.ObjectId } | null)?._id ?? null;
  }

  const orders = await Order.find(base, { _id: 1 }).sort({ updatedAt: -1 }).limit(20).lean();
  const ids = (orders as { _id: mongoose.Types.ObjectId }[]).map((o) => o._id);
  if (!ids.length) return null;

  const reviewed = await Review.find(
    { user: userId, product: productId, order: { $in: ids } },
    { order: 1 }
  ).lean();
  const used = new Set((reviewed as { order: mongoose.Types.ObjectId }[]).map((r) => r.order.toString()));

  return ids.find((id) => !used.has(id.toString())) ?? null;
}
