import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { AppSetting } from '@/lib/models';
import { paymentConfig } from '@/lib/app-settings';

// Only these groups are safe to expose — credential groups (twilio, email, payment)
// must never reach the browser.
const PUBLIC_GROUPS = ['general', 'social', 'delivery', 'seo'];

export async function GET() {
  try {
    await connectDB();
    const settings = await AppSetting.find(
      { group: { $in: PUBLIC_GROUPS } },
      { key: 1, value: 1 }
    ).lean();

    const data: Record<string, unknown> = {};
    for (const s of settings as { key: string; value: unknown }[]) {
      if (s.value !== undefined) data[s.key] = s.value;
    }

    // Checkout needs to know whether it can offer each payment method. These are
    // computed booleans, never the keys themselves — the checkout page was
    // reading `onlinePaymentEnabled`, which nothing had ever set, so the online
    // option could never appear no matter how the gateway was configured.
    const pay = await paymentConfig();
    data.onlinePaymentEnabled = pay.ready;
    data.codEnabled = pay.codEnabled;
    data.currency = pay.currency;
    delete data.razorpay_key_id; // public flag only; the id goes out per-order

    return NextResponse.json({ status: true, message: 'Settings fetched', data });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}
