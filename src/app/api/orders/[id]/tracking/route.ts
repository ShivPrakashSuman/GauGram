import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Order } from '@/lib/models';
import { ok, fail } from '@/lib/api-crud';

// Public on purpose: the track-order page is for people who have an order
// number but may not be signed in. Only shipping progress is returned.
export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { id } = await ctx.params;

    const or: any[] = [{ orderNumber: id }];
    if (mongoose.isValidObjectId(id)) or.push({ _id: id });

    const order = await Order.findOne({ $or: or, isDeleted: { $ne: true } })
      .select('orderNumber status paymentStatus trackingHistory createdAt total')
      .lean();

    return order ? ok(order, 'Fetched') : fail('Order not found', 404);
  } catch (error: any) {
    return fail(error.message);
  }
}
