import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Order } from '@/lib/models';
import { ADMIN_ROLES } from '@/lib/constants';
import { ok, fail, requireUser } from '@/lib/api-crud';

export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { user, res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    // Track-order accepts an order number as well as an id.
    const or: any[] = [{ orderNumber: id }];
    if (mongoose.isValidObjectId(id)) or.push({ _id: id });

    const query: any = { $or: or, isDeleted: { $ne: true } };
    if (!ADMIN_ROLES.includes(user!.role as never)) query.user = user!.id;

    const order = await Order.findOne(query)
      .populate('customer', 'name phone email')
      .populate('user', 'name phone email')
      .populate('items.product', 'name slug images')
      .lean();

    return order ? ok(order, 'Fetched') : fail('Order not found', 404);
  } catch (error: any) {
    return fail(error.message);
  }
}
