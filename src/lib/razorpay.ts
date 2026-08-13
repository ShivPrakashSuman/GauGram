import crypto from 'crypto';
import { paymentConfig } from '@/lib/app-settings';

const API = 'https://api.razorpay.com/v1';

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  receipt?: string;
  status: string;
}

/**
 * Creates the order on Razorpay's side.
 *
 * The checkout widget needs a real `order_id` — without one it cannot open, and
 * the signature returned afterwards has nothing to be checked against. This was
 * the missing half of the integration: the app knew how to verify a payment but
 * never asked the gateway to start one.
 */
export async function createRazorpayOrder(input: {
  amountInRupees: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrder> {
  const { keyId, keySecret, currency } = await paymentConfig();
  if (!keyId || !keySecret) throw new Error('Online payment is not configured');

  const res = await fetch(`${API}/orders`, {
    method: 'POST',
    headers: {
      // Basic auth with the key pair — the secret never leaves this request.
      Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      // Razorpay works in the smallest unit, so rupees become paise.
      amount: Math.round(input.amountInRupees * 100),
      currency,
      receipt: input.receipt.slice(0, 40),
      notes: input.notes,
    }),
    signal: AbortSignal.timeout(20_000),
  });

  const body = await res.json();
  if (!res.ok) {
    throw new Error(body?.error?.description || 'Could not start the payment');
  }
  return body as RazorpayOrder;
}

/**
 * Razorpay signs "<order_id>|<payment_id>" with the key secret. Comparing with
 * `timingSafeEqual` avoids leaking, byte by byte, how much of a forged
 * signature was correct.
 */
export function verifyRazorpaySignature(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string
) {
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
