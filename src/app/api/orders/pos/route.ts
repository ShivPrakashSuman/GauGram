import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Customer, CustomerDelivery, Order } from '@/lib/models';
import { fail, requireUser } from '@/lib/api-crud';
import { priceCart, decrementStock, makeOrderNumber } from '@/lib/order-pricing';
import { monthKeyOf } from '@/lib/customer-ledger';

/**
 * Over-the-counter sale with real products: priced from the catalogue, stock
 * decremented, and recorded as paid — unless it goes on a customer's khata,
 * in which case it is left unpaid and mirrored into their monthly account so
 * the same goods are not billed twice.
 */
export async function POST(request: Request) {
  try {
    const { user, res } = await requireUser(request);
    if (res) return res;
    await connectDB();

    const body = await request.json();
    const discount = Number(body.discount) || 0;
    if (discount < 0) return fail('Discount cannot be negative', 400);

    const onKhata = Boolean(body.onKhata);
    let customer: { _id: mongoose.Types.ObjectId; name: string } | null = null;
    if (body.customer) {
      if (!mongoose.isValidObjectId(body.customer)) return fail('Select a valid customer', 400);
      customer = (await Customer.findById(body.customer).select('name').lean()) as any;
      if (!customer) return fail('Customer not found', 404);
    }
    if (onKhata && !customer) {
      return fail('Pick the customer whose khata this goes on', 400);
    }

    const { items, subtotal, gstAmount, total } = await priceCart(body.items, discount, {
      checkStock: true,
    });

    const saleDate = body.saleDate ? new Date(body.saleDate) : new Date();
    if (Number.isNaN(saleDate.getTime())) return fail('That sale date is not a date', 400);
    if (saleDate.getTime() > Date.now() + 60_000) return fail('A sale cannot be dated in the future', 400);

    const order = new Order({
      orderNumber: makeOrderNumber('POS'),
      channel: 'pos',
      customer: customer?._id,
      items,
      subtotal,
      gstAmount,
      discount,
      total,
      paymentMethod: onKhata ? 'COD' : body.paymentMethod || 'Cash',
      paymentStatus: onKhata ? 'pending' : 'paid',
      status: 'Delivered',
      notes: body.notes,
      createdAt: saleDate,
      trackingHistory: [
        { status: 'Delivered', note: onKhata ? 'Counter sale on khata' : 'Counter sale', at: saleDate },
      ],
      createdBy: user!.id,
    });
    // Timestamps would otherwise stamp "now" over a back-dated sale, and the
    // takings would land on the wrong day.
    order.$timestamps(false);
    await order.save();

    // The khata is built from delivery rows, so a sale on account has to appear
    // there — that is the record the month-end settlement reads.
    if (onKhata && customer) {
      await CustomerDelivery.create({
        customer: customer._id,
        order: order._id,
        deliveryDate: saleDate,
        monthKey: monthKeyOf(saleDate),
        items: items.map((i) => ({
          product: i.product,
          name: i.name,
          qty: i.qty,
          unit: i.unit,
          rate: i.rate,
          amount: i.amount,
        })),
        totalAmount: total,
        notes: [body.notes, `Counter sale ${order.orderNumber}`].filter(Boolean).join(' — '),
        createdBy: user!.id,
      });
    }

    await decrementStock(items);

    return NextResponse.json(
      {
        status: true,
        message: onKhata ? `Added to ${customer!.name}'s khata` : 'Sale recorded',
        data: { ...order.toObject(), customer: customer ? { _id: customer._id, name: customer.name } : undefined },
      },
      { status: 201 }
    );
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
