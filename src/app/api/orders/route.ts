import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Customer, Order } from '@/lib/models';
import { ADMIN_ROLES } from '@/lib/constants';
import {
  buildListQuery, paginationOf, ok, fail, requireUser,
} from '@/lib/api-crud';
import { priceCart, decrementStock, makeOrderNumber } from '@/lib/order-pricing';
import { paymentConfig } from '@/lib/app-settings';
import { createRazorpayOrder } from '@/lib/razorpay';

export async function GET(request: Request) {
  try {
    const { user, res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const { page, limit, sort, filter, searchParams } = buildListQuery(request, {
      searchFields: ['orderNumber'],
      filterFields: ['status', 'paymentStatus', 'channel'],
      baseFilter: { isDeleted: { $ne: true } },
    });

    // Customers may only ever see their own orders; staff see everything, and
    // may narrow to one customer with ?customer=.
    const isStaff = ADMIN_ROLES.includes(user!.role as never);
    if (!isStaff) {
      filter.user = user!.id;
    } else {
      const customer = searchParams.get('customer');
      if (customer) filter.customer = customer;
    }

    const [items, total] = await Promise.all([
      Order.find(filter)
        // A list never needs the delivery code or its hash. `code` is already
        // `select: false`; excluding the whole subtree keeps the hash out too,
        // and out of anything that later renders this payload.
        .select('-deliveryOtp')
        .populate('customer', 'name phone')
        .populate('user', 'name phone')
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Order.countDocuments(filter),
    ]);

    return ok(items, 'Fetched', { pagination: paginationOf(total, page, limit) });
  } catch (error: any) {
    return fail(error.message);
  }
}

export async function POST(request: Request) {
  try {
    const { user, res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const body = await request.json();
    const pay = await paymentConfig();
    const method = body.paymentMethod || 'COD';

    if (method === 'COD' && !pay.codEnabled) {
      return fail('Cash on delivery is switched off — please pay online', 400);
    }
    if (method === 'Razorpay' && !pay.ready) {
      return fail('Online payment is not configured yet — please choose cash on delivery', 400);
    }

    const { items, subtotal, gstAmount, total } = await priceCart(body.items, body.discount);

    // Accounts that predate the signup hook have no profile yet, so make one on
    // the way through rather than leaving the order unattached.
    const customer = await Customer.findOneAndUpdate(
      { $or: [{ user: user!.id }, { userId: user!.id }] },
      {
        $setOnInsert: {
          user: user!.id,
          userId: user!.id,
          name: user!.name || 'Customer',
          email: user!.email,
          phone: body.deliveryAddress?.phone || '',
          status: 'active',
        },
      },
      { upsert: true, new: true }
    );

    const order = await Order.create({
      orderNumber: makeOrderNumber('ORD'),
      channel: 'online',
      user: user!.id,
      customer: customer?._id,
      items,
      subtotal,
      gstAmount,
      deliveryCharge: Number(body.deliveryCharge) || 0,
      discount: Number(body.discount) || 0,
      total: total + (Number(body.deliveryCharge) || 0),
      paymentMethod: method,
      paymentStatus: 'pending',
      status: 'Pending',
      deliveryAddress: body.deliveryAddress,
      deliveryDistanceKm: body.deliveryDistanceKm,
      notes: body.notes,
      trackingHistory: [{ status: 'Pending', note: 'Order placed', at: new Date() }],
      createdBy: user!.id,
    });

    await decrementStock(items);

    // Razorpay needs a real order on its side before the widget can open. If
    // that call fails the sale is not lost — the order stays as unpaid and the
    // customer is told to pay on delivery instead.
    let razorpay;
    if (method === 'Razorpay' && pay.ready) {
      try {
        const rzp = await createRazorpayOrder({
          amountInRupees: order.total,
          receipt: order.orderNumber,
          notes: { orderId: String(order._id) },
        });
        order.razorpayOrderId = rzp.id;
        await order.save();
        razorpay = {
          // Only the public key id — the secret never leaves the server.
          key: pay.keyId,
          orderId: rzp.id,
          amount: rzp.amount,
          currency: rzp.currency,
        };
      } catch (err: any) {
        console.error('Razorpay order failed:', err?.message);
      }
    }

    return NextResponse.json(
      { status: true, message: 'Order placed', data: { ...order.toObject(), razorpay } },
      { status: 201 }
    );
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
