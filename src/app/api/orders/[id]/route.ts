import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Order } from '@/lib/models';
import { ADMIN_ROLES, ORDER_CHANNEL, ORDER_STATUS } from '@/lib/constants';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { isActive, otpConfig, otpStatus } from '@/lib/delivery-otp';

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
    const isStaff = ADMIN_ROLES.includes(user!.role as never);
    if (!isStaff) query.user = user!.id;

    let find = Order.findOne(query)
      .populate('customer', 'name phone email')
      .populate('user', 'name phone email')
      .populate('items.product', 'name slug images');

    // The digits go to the customer whose order this is and to nobody else —
    // staff, riders included, only ever see the status of the code. `query.user`
    // above is what makes this branch safe: a non-staff caller can only ever
    // load their own order.
    if (!isStaff) find = find.select('+deliveryOtp.code');

    const order = (await find.lean()) as any;
    if (!order) return fail('Order not found', 404);

    const config = await otpConfig();
    const otp = order.deliveryOtp;
    const status = {
      ...otpStatus(otp),
      enabled: config.enabled,
      // Only online deliveries carry a code; a counter sale is handed over in person.
      applicable:
        config.enabled &&
        order.channel === ORDER_CHANNEL.ONLINE &&
        order.status !== ORDER_STATUS.CANCELLED,
    };

    // Never ship the hash, and never keep a stale code on a used or dead one.
    const code = !isStaff && isActive(otp) ? otp?.code : undefined;
    order.deliveryOtp = { ...status, ...(code ? { code } : {}) };

    return ok(order, 'Fetched');
  } catch (error: any) {
    return fail(error.message);
  }
}
