import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Order } from '@/lib/models';
import { PAYMENT_STATUS } from '@/lib/constants';
import { ok, fail, requireUser } from '@/lib/api-crud';

const VALID = Object.values(PAYMENT_STATUS);

async function setPaymentStatus(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { res } = await requireUser(request);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Order not found', 404);

    const { paymentStatus } = await request.json();
    if (!VALID.includes(paymentStatus)) {
      return fail(`Payment status must be one of: ${VALID.join(', ')}`, 400);
    }

    const order = await Order.findByIdAndUpdate(id, { paymentStatus }, { new: true });
    return order ? ok(order, 'Payment status updated') : fail('Order not found', 404);
  } catch (error: any) {
    return fail(error.message, 400);
  }
}

export const PUT = setPaymentStatus;
export const PATCH = setPaymentStatus;
export const POST = setPaymentStatus;
