import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Order } from '@/lib/models';
import { ORDER_STATUS } from '@/lib/constants';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { MAX_ATTEMPTS, compareOtp, isExpired, otpStatus } from '@/lib/delivery-otp';

/**
 * The rider types the digits the customer read out. A match — and only a match —
 * moves the order to Delivered.
 *
 * Everything is checked against the stored hash, so the code never has to be
 * loaded or returned here. A wrong code burns one of five attempts; running out
 * forces a re-send rather than leaving the code open to being guessed, which
 * matters because six digits is only a million combinations.
 */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { user, res } = await requireUser(request);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Order not found', 404);

    const code = String((await request.json())?.code ?? '').replace(/\D/g, '');
    if (!code) return fail('Enter the code the customer received', 400);

    const order = await Order.findById(id);
    if (!order) return fail('Order not found', 404);

    if (order.status === ORDER_STATUS.CANCELLED) return fail('This order was cancelled', 400);
    if (order.deliveryOtp?.verifiedAt) return fail('This delivery is already confirmed', 400);

    const otp = order.deliveryOtp;
    if (!otp?.codeHash) return fail('No code has been sent for this order yet', 400);
    if (isExpired(otp)) return fail('That code has expired — send a new one', 400);
    if ((otp.attempts ?? 0) >= MAX_ATTEMPTS) {
      return fail('Too many wrong attempts — send a new code', 429);
    }

    if (!(await compareOtp(code, otp.codeHash))) {
      order.deliveryOtp.attempts = (otp.attempts ?? 0) + 1;
      await order.save();
      const left = Math.max(0, MAX_ATTEMPTS - order.deliveryOtp.attempts);
      return fail(
        left ? `Incorrect code — ${left} ${left === 1 ? 'attempt' : 'attempts'} left` : 'Incorrect code — send a new code',
        400
      );
    }

    const now = new Date();
    order.deliveryOtp.verifiedAt = now;
    order.deliveryOtp.verifiedBy = user!.id;
    // The code has done its job; clearing the customer's copy stops an old
    // screenshot from looking like a live code.
    order.deliveryOtp.code = undefined;
    order.status = ORDER_STATUS.DELIVERED;
    order.trackingHistory.push({
      status: ORDER_STATUS.DELIVERED,
      note: `Delivery confirmed with customer OTP by ${user!.name || user!.email || 'staff'}`,
      at: now,
    });
    await order.save();

    return ok(
      { status: order.status, otp: otpStatus(order.deliveryOtp) },
      'Delivery confirmed — order marked Delivered'
    );
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
