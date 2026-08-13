import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Order } from '@/lib/models';
import { ORDER_STATUS } from '@/lib/constants';
import { ok, fail, requireUser } from '@/lib/api-crud';

const VALID = Object.values(ORDER_STATUS);

async function setStatus(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { user, res } = await requireUser(request);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Order not found', 404);

    const { status, note } = await request.json();
    if (!VALID.includes(status)) return fail(`Status must be one of: ${VALID.join(', ')}`, 400);

    const order = await Order.findByIdAndUpdate(
      id,
      {
        status,
        // Every status change is appended so the customer's tracking page shows
        // the whole journey, not just the latest state.
        $push: { trackingHistory: { status, note: note || `Marked ${status}`, at: new Date() } },
        updatedBy: user!.id,
      },
      { new: true }
    );

    return order ? ok(order, 'Status updated') : fail('Order not found', 404);
  } catch (error: any) {
    return fail(error.message, 400);
  }
}

export const PUT = setStatus;
export const PATCH = setStatus;
export const POST = setStatus;
