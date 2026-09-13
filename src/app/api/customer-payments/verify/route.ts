import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { CustomerPayment } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { allocateCustomerPayment } from '@/lib/customer-ledger';
import { paymentConfig } from '@/lib/app-settings';
import { verifyRazorpaySignature } from '@/lib/razorpay';

/**
 * Confirms a customer's online payment. Without the gateway secret the signature
 * cannot be checked, and accepting the callback anyway would let anyone mark
 * their khata paid.
 */
export async function POST(request: Request) {
  try {
    const { res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const { keySecret: secret } = await paymentConfig();
    if (!secret) return fail('Online payment is not configured', 503);

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await request.json();

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return fail('Incomplete payment details', 400);
    }

    if (!verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature, secret)) {
      return fail('Payment signature did not match', 400);
    }

    // Which row settles is decided by the signed gateway order, never by a
    // `paymentId` in the body. That parameter is deliberately ignored: a caller
    // could pair a real signature from their own ₹1 payment with somebody
    // else's paymentId and clear that khata for free.
    const pending = await CustomerPayment.findOne({
      razorpayOrderId: razorpay_order_id,
    }).lean<{
      _id: mongoose.Types.ObjectId;
      customer: string;
      amount: number;
      monthKey?: string;
      status?: string;
    }>();
    if (!pending) return fail('Payment not found', 404);

    // Already settled: allocating a second time would credit the khata twice.
    if (pending.status !== 'pending') return fail('This payment is already confirmed', 409);

    const paymentId = String(pending._id);

    // Only now is the money real, so only now does it settle anything: the
    // split is worked out at confirmation, oldest month first.
    const allocations = await allocateCustomerPayment(
      pending.customer,
      pending.amount,
      pending.monthKey || 'oldest',
      paymentId
    );

    const payment = await CustomerPayment.findByIdAndUpdate(
      paymentId,
      { status: 'success', reference: razorpay_payment_id, paidAt: new Date(), allocations },
      { new: true }
    );

    return payment ? ok(payment, 'Payment confirmed') : fail('Payment not found', 404);
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
