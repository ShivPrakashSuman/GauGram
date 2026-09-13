import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Customer, CustomerPayment } from '@/lib/models';
import { MANAGER_ROLES } from '@/lib/constants';
import {
  buildListQuery, paginationOf, ok, fail, requireUser,
} from '@/lib/api-crud';
import { allocateCustomerPayment } from '@/lib/customer-ledger';

// The admin's payment history — every rupee received, newest first.
export async function GET(request: Request) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { page, limit, sort, filter } = buildListQuery(request, {
      filterFields: ['customer', 'monthKey', 'method', 'status'],
      defaultSort: 'paidAt',
    });

    const [items, total, received] = await Promise.all([
      CustomerPayment.find(filter)
        .populate('customer', 'name phone')
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      CustomerPayment.countDocuments(filter),
      CustomerPayment.aggregate([
        { $match: { ...filter, status: 'success' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
    ]);

    return ok(items, 'Fetched', {
      pagination: paginationOf(total, page, limit),
      totalReceived: received[0]?.total ?? 0,
    });
  } catch (error: any) {
    return fail(error.message);
  }
}

/**
 * An admin recording money handed over at the counter — confirmed on the spot.
 *
 * `applyTo` decides which months it settles: 'oldest' (the default) clears the
 * oldest unpaid month first, 'current' forces it onto this month, and a
 * '2026-08' style key targets one month exactly.
 */
export async function POST(request: Request) {
  try {
    const { user, res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const body = await request.json();
    if (!body.customer || !mongoose.isValidObjectId(body.customer)) {
      return fail('Select a customer', 400);
    }
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) return fail('Enter an amount greater than 0', 400);

    const applyTo = body.applyTo || body.monthKey || 'oldest';
    if (applyTo !== 'oldest' && applyTo !== 'current' && !/^\d{4}-\d{2}$/.test(applyTo)) {
      return fail('applyTo must be "oldest", "current", or a month like 2026-08', 400);
    }

    const customer = await Customer.findById(body.customer).select('_id').lean();
    if (!customer) return fail('Customer not found', 404);

    const allocations = await allocateCustomerPayment(body.customer, amount, applyTo);

    const payment = await CustomerPayment.create({
      customer: body.customer,
      amount,
      paidAt: body.paidAt ? new Date(body.paidAt) : new Date(),
      monthKey: body.monthKey || undefined,
      allocations,
      method: body.method || 'cash',
      reference: body.reference,
      notes: body.notes,
      status: 'success',
      selfPaid: false,
      createdBy: user!.id,
    });

    return NextResponse.json({ status: true, message: 'Payment recorded', data: payment }, { status: 201 });
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
