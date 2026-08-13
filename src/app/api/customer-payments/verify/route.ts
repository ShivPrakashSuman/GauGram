import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { CustomerPayment } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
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

    const { paymentId, razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      await request.json();

    if (!mongoose.isValidObjectId(paymentId)) return fail('Payment not found', 404);
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return fail('Incomplete payment details', 400);
    }

    if (!verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature, secret)) {
      return fail('Payment signature did not match', 400);
    }

    const payment = await CustomerPayment.findByIdAndUpdate(
      paymentId,
      { status: 'success', reference: razorpay_payment_id, paidAt: new Date() },
      { new: true }
    );

    return payment ? ok(payment, 'Payment confirmed') : fail('Payment not found', 404);
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
