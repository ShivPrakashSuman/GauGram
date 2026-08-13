import { connectDB } from '@/lib/db';
import { Order } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { paymentConfig } from '@/lib/app-settings';
import { verifyRazorpaySignature } from '@/lib/razorpay';

// Razorpay confirms a payment by signing "<orderId>|<paymentId>" with the API
// secret. Without the secret configured the signature cannot be checked, and
// accepting the callback anyway would let anyone mark an order paid.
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

    const order = await Order.findOneAndUpdate(
      { razorpayOrderId: razorpay_order_id },
      {
        paymentStatus: 'paid',
        razorpayPaymentId: razorpay_payment_id,
        $push: { trackingHistory: { status: 'Confirmed', note: 'Payment received', at: new Date() } },
        status: 'Confirmed',
      },
      { new: true }
    );

    return order ? ok(order, 'Payment verified') : fail('Order not found', 404);
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
