import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Order } from '@/lib/models';
import { ORDER_STATUS } from '@/lib/constants';
import { ok, fail, requireUser } from '@/lib/api-crud';
import {
  RESEND_COOLDOWN_MS,
  generateOtp,
  hashOtp,
  otpConfig,
  otpStatus,
  sendOtpToCustomer,
} from '@/lib/delivery-otp';
import { readSettings } from '@/lib/app-settings';

/** Staff-facing: what state this order's delivery code is in. */
export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { res } = await requireUser(request);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Order not found', 404);

    const order = await Order.findById(id, { deliveryOtp: 1, status: 1 }).lean();
    if (!order) return fail('Order not found', 404);

    const config = await otpConfig();
    return ok({ ...otpStatus((order as any).deliveryOtp), enabled: config.enabled }, 'Fetched');
  } catch (error: any) {
    return fail(error.message);
  }
}

/**
 * Issues a fresh code and sends it to the customer.
 *
 * Re-issuing invalidates the previous code, which is what makes this the escape
 * hatch when the customer never got the first one or burned all their attempts.
 */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { user, res } = await requireUser(request);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Order not found', 404);

    const config = await otpConfig();
    if (!config.enabled) return fail('Delivery OTP is turned off in Settings', 400);

    const order = await Order.findById(id)
      .populate('customer', 'name phone email')
      .populate('user', 'name phone email');
    if (!order) return fail('Order not found', 404);

    if (order.status === ORDER_STATUS.CANCELLED) return fail('This order was cancelled', 400);
    if (order.status === ORDER_STATUS.DELIVERED) return fail('This order is already delivered', 400);

    const last = order.deliveryOtp?.lastSentAt ? new Date(order.deliveryOtp.lastSentAt).getTime() : 0;
    const wait = last + RESEND_COOLDOWN_MS - Date.now();
    if (wait > 0) return fail(`Please wait ${Math.ceil(wait / 1000)}s before sending another code`, 429);

    const code = generateOtp();
    const now = new Date();

    const contact = (order.customer ?? order.user) as { email?: string; phone?: string } | undefined;
    const settings = await readSettings(['business_name']);
    const sent = await sendOtpToCustomer({
      code,
      orderNumber: order.orderNumber,
      email: contact?.email,
      phone: contact?.phone,
      businessName: settings.business_name as string,
      ttlMinutes: config.ttlMinutes,
    });

    order.deliveryOtp = {
      code,
      codeHash: await hashOtp(code),
      issuedAt: now,
      expiresAt: new Date(now.getTime() + config.ttlMinutes * 60_000),
      // A new code starts the attempt budget over.
      attempts: 0,
      verifiedAt: undefined,
      verifiedBy: undefined,
      lastSentAt: now,
      sendCount: (order.deliveryOtp?.sendCount ?? 0) + 1,
      channels: sent.sentChannels,
    };
    order.trackingHistory.push({
      status: order.status,
      note: sent.delivered
        ? `Delivery code sent to customer (${sent.sentChannels.join(', ')})`
        : 'Delivery code generated — customer can read it on their order page',
      at: now,
    });
    await order.save();

    return ok(
      {
        ...otpStatus(order.deliveryOtp),
        enabled: true,
        delivered: sent.delivered,
        // Surfaced so the dashboard can tell the rider to fall back to the
        // customer's own screen instead of silently failing.
        channelErrors: sent.results.filter((r) => !r.sent).map((r) => r.error).filter(Boolean),
      },
      sent.delivered
        ? `Code sent to the customer (${sent.sentChannels.join(', ')})`
        : 'Code generated — ask the customer to open their order page to read it'
    );
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
