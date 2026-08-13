import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Order, Product } from '@/lib/models';
import { ADMIN_ROLES, ORDER_STATUS } from '@/lib/constants';
import { ok, fail, requireUser } from '@/lib/api-crud';

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { user, res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Order not found', 404);

    const isStaff = ADMIN_ROLES.includes(user!.role as never);
    const query: any = { _id: id, isDeleted: { $ne: true } };
    if (!isStaff) query.user = user!.id;

    const order = await Order.findOne(query);
    if (!order) return fail('Order not found', 404);
    if (order.status === ORDER_STATUS.CANCELLED) return fail('Order is already cancelled', 400);
    // Counter and POS sales are recorded as Delivered the moment they happen, so
    // staff must be able to reverse a mis-entered one. Customers still cannot
    // cancel something that has already reached them.
    if (order.status === ORDER_STATUS.DELIVERED && !isStaff) {
      return fail('A delivered order cannot be cancelled — please contact us', 400);
    }

    // Put the stock back — a cancelled order never consumed it.
    await Promise.all(
      (order.items ?? []).map((i: any) =>
        i.product ? Product.updateOne({ _id: i.product }, { $inc: { stockQty: Math.abs(i.qty) } }) : null
      )
    );

    order.status = ORDER_STATUS.CANCELLED;
    order.trackingHistory.push({
      status: ORDER_STATUS.CANCELLED,
      note: (await request.json().catch(() => ({})))?.reason || 'Cancelled',
      at: new Date(),
    });
    await order.save();

    return ok(order, 'Order cancelled');
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
