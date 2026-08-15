import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Order } from '@/lib/models';
import { MANAGER_ROLES, ORDER_CHANNEL, ORDER_STATUS } from '@/lib/constants';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { otpConfig } from '@/lib/delivery-otp';

const VALID = Object.values(ORDER_STATUS);

async function setStatus(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { user, res } = await requireUser(request);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Order not found', 404);

    const { status, note, override } = await request.json();
    if (!VALID.includes(status)) return fail(`Status must be one of: ${VALID.join(', ')}`, 400);

    const order = await Order.findById(id);
    if (!order) return fail('Order not found', 404);

    /*
     * Delivered is the one status that cannot simply be selected.
     *
     * The whole point of the delivery code is that an order counts as received
     * only once the customer has handed over digits only they were given — so
     * this endpoint has to refuse the shortcut, otherwise a rider could mark a
     * doorstep drop as delivered from anywhere. Owners and admins keep an
     * explicit override for the real cases (customer lost their phone, code
     * never arrived); it is recorded in the timeline rather than hidden.
     *
     * Counter and POS sales are handed over across the counter and never carry a
     * code, so they are exempt.
     */
    let statusNote = note;
    if (
      status === ORDER_STATUS.DELIVERED &&
      order.status !== ORDER_STATUS.DELIVERED &&
      order.channel === ORDER_CHANNEL.ONLINE &&
      !order.deliveryOtp?.verifiedAt
    ) {
      const { enabled } = await otpConfig();
      if (enabled) {
        const isManager = MANAGER_ROLES.includes(user!.role as never);
        if (!override) {
          return fail(
            'Confirm this delivery with the customer’s OTP. Send the code, then enter it to complete the order.',
            409
          );
        }
        if (!isManager) {
          return fail('Only an admin can mark a delivery complete without the customer’s OTP', 403);
        }
        statusNote = `${note ? `${note} — ` : ''}Marked delivered without OTP by ${user!.name || user!.email || 'admin'}`;
      }
    }

    order.status = status;
    // Every status change is appended so the customer's tracking page shows
    // the whole journey, not just the latest state.
    order.trackingHistory.push({
      status,
      note: statusNote || `Marked ${status}`,
      at: new Date(),
    });
    await order.save();

    return ok(order, 'Status updated');
  } catch (error: any) {
    return fail(error.message, 400);
  }
}

export const PUT = setStatus;
export const PATCH = setStatus;
export const POST = setStatus;
