import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Order } from '@/lib/models';
import { fail, requireUser } from '@/lib/api-crud';
import { makeOrderNumber } from '@/lib/order-pricing';

// Quick daily-takings entry: a lump sum with no product breakdown, so nothing
// is deducted from stock. This is what the existing CNT-* orders are.
export async function POST(request: Request) {
  try {
    const { user, res } = await requireUser(request);
    if (res) return res;
    await connectDB();

    const body = await request.json();
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) return fail('Enter a sale amount greater than 0', 400);

    const saleDate = body.saleDate ? new Date(body.saleDate) : new Date();
    if (Number.isNaN(saleDate.getTime())) return fail('That sale date is not a date', 400);
    if (saleDate.getTime() > Date.now() + 60_000) return fail('A sale cannot be dated in the future', 400);

    const order = new Order({
      orderNumber: makeOrderNumber('CNT'),
      channel: 'counter',
      items: [{ name: 'Counter Sale', qty: 1, unit: 'PCS', rate: amount, gstPercent: 0, amount }],
      subtotal: amount,
      gstAmount: 0,
      discount: 0,
      total: amount,
      paymentMethod: body.paymentMethod || 'Cash',
      paymentStatus: 'paid',
      status: 'Delivered',
      notes: body.notes,
      createdAt: saleDate,
      trackingHistory: [{ status: 'Delivered', note: 'Daily counter sale', at: saleDate }],
      createdBy: user!.id,
    });
    // Keep a back-dated entry on its own day rather than letting the timestamp
    // plugin stamp "now" over it.
    order.$timestamps(false);
    await order.save();

    return NextResponse.json({ status: true, message: 'Sale recorded', data: order }, { status: 201 });
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
