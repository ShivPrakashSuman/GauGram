import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Order } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { priceCart, decrementStock, makeOrderNumber } from '@/lib/order-pricing';

// Over-the-counter sale with real products: priced from the catalogue, stock
// decremented, and recorded as already paid.
export async function POST(request: Request) {
  try {
    const { user, res } = await requireUser(request);
    if (res) return res;
    await connectDB();

    const body = await request.json();
    const discount = Number(body.discount) || 0;
    const { items, subtotal, gstAmount, total } = await priceCart(body.items, discount);

    const saleDate = body.saleDate ? new Date(body.saleDate) : new Date();

    const order = await Order.create({
      orderNumber: makeOrderNumber('POS'),
      channel: 'pos',
      items,
      subtotal,
      gstAmount,
      discount,
      total,
      paymentMethod: body.paymentMethod || 'Cash',
      paymentStatus: 'paid',
      status: 'Delivered',
      notes: body.notes,
      createdAt: saleDate,
      trackingHistory: [{ status: 'Delivered', note: 'Counter sale', at: saleDate }],
      createdBy: user!.id,
    });

    await decrementStock(items);

    return NextResponse.json({ status: true, message: 'Sale recorded', data: order }, { status: 201 });
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
