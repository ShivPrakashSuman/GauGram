import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Customer, Order } from '@/lib/models';
import { ADMIN_ROLES } from '@/lib/constants';
import {
  buildListQuery, paginationOf, ok, fail, requireUser,
} from '@/lib/api-crud';
import { priceCart, decrementStock, makeOrderNumber } from '@/lib/order-pricing';
import { deliveryQuote } from '@/lib/delivery-quote';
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

    // Customers always only see their own orders; staff see everything unless
    // `?mine=true` is passed (for their personal storefront purchases), or they
    // filter to a specific customer with `?customer=`.
    const isStaff = ADMIN_ROLES.includes(user!.role as never);
    const mineOnly = searchParams.get('mine') === 'true';
    if (!isStaff || mineOnly) {
      filter.user = user!.id;
    } else {
      const customer = searchParams.get('customer');
      if (customer) filter.customer = customer;
    }

    // `?date=2026-09-09` for one day's takings, or `?from=&to=` for a range.
    // The till needs "what has this shift sold" without pulling every order.
    const day = searchParams.get('date');
    const from = day || searchParams.get('from');
    const to = searchParams.get('to');
    if (from || to) {
      const range: Record<string, Date> = {};
      if (from) range.$gte = new Date(`${from}T00:00:00`);
      if (day) range.$lt = new Date(new Date(`${day}T00:00:00`).getTime() + 86_400_000);
      else if (to) range.$lt = new Date(new Date(`${to}T00:00:00`).getTime() + 86_400_000);
      if (Object.values(range).every((d) => !Number.isNaN(d.getTime()))) {
        filter.createdAt = range;
      }
    }

    const [items, total, summed] = await Promise.all([
      Order.find(filter)
        // A list never needs the delivery code or its hash, so both are dropped
        // by name. Excluding the whole `deliveryOtp` subtree looks tidier but
        // collides with the schema's own `select: false` on `deliveryOtp.code`,
        // and mongoose rejects the query outright ("Path collision at
        // deliveryOtp.code") — which took every order list down with it.
        .select('-deliveryOtp.code -deliveryOtp.codeHash')
        .populate('customer', 'name phone')
        .populate('user', 'name phone')
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Order.countDocuments(filter),
      // Totals for the whole filter, not just the page on screen — a till
      // showing "today: 3 sales" from a paginated slice would be a lie.
      Order.aggregate([
        { $match: filter },
        { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } },
      ]),
    ]);

    return ok(items, 'Fetched', {
      pagination: paginationOf(total, page, limit),
      summary: { count: summed[0]?.count ?? 0, total: Math.round((summed[0]?.total ?? 0) * 100) / 100 },
    });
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

    // No discount is taken from the request. There is no coupon system on the
    // storefront (`setCoupon` in the cart store is never called with an amount),
    // and `priceCart` subtracts whatever it is given — so a posted
    // `{"discount": 99999}` clamped the total to 0 and bought the cart for free.
    // A manual discount stays a counter-staff action, on the POS route.
    const { items, subtotal, gstAmount, total } = await priceCart(body.items, 0);

    // Charged from the same helper that quoted it at checkout, never from the
    // body: the checkout page sends no `deliveryCharge` at all, so the fee shown
    // in the order summary was silently dropped from every online order.
    const quote = await deliveryQuote(
      Number(body.deliveryAddress?.lat),
      Number(body.deliveryAddress?.lng)
    );
    if (quote.configured && quote.distanceKm !== null && !quote.allowed) {
      return fail(
        `Sorry, you are ${quote.distanceKm} km away and we deliver within ${quote.maxRadiusKm} km`,
        400
      );
    }
    if (quote.minimumOrder > 0 && subtotal < quote.minimumOrder) {
      return fail(`Minimum order is ₹${quote.minimumOrder}`, 400);
    }
    const deliveryCharge = quote.deliveryFee;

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
      deliveryCharge,
      discount: 0,
      total: total + deliveryCharge,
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
