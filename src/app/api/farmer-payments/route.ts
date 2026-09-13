import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { FarmerPayment } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { allocatePayment, recomputeFarmerTotals } from '@/lib/milk-ledger';
import { MANAGER_ROLES } from '@/lib/constants';

/** Payment history, newest first — for one farmer or across all of them. */
export async function GET(request: Request) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { searchParams } = new URL(request.url);
    const farmer = searchParams.get('farmer');
    const limit = Math.min(200, Number(searchParams.get('limit')) || 50);

    const filter: Record<string, unknown> = {};
    if (farmer) {
      if (!mongoose.isValidObjectId(farmer)) return fail('Farmer not found', 404);
      filter.farmer = new mongoose.Types.ObjectId(farmer);
    }

    const payments = await FarmerPayment.find(filter)
      .populate('farmer', 'name phone village')
      .sort({ paidAt: -1, createdAt: -1 })
      .limit(limit)
      .lean();

    return ok(payments, 'Fetched');
  } catch (error: any) {
    return fail(error.message);
  }
}

/**
 * Records money handed to a farmer.
 *
 * `applyTo` decides which months it settles: 'oldest' (default) walks the unpaid
 * months from the top, 'current' forces it onto this month, and a '2026-08'
 * style key targets one month exactly.
 */
export async function POST(request: Request) {
  try {
    const { user, res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const body = await request.json();
    const farmerId = body.farmer;
    if (!farmerId || !mongoose.isValidObjectId(farmerId)) return fail('Select a farmer', 400);

    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) return fail('Enter an amount above zero', 400);

    const applyTo = body.applyTo || 'oldest';
    if (applyTo !== 'oldest' && applyTo !== 'current' && !/^\d{4}-\d{2}$/.test(applyTo)) {
      return fail('applyTo must be "oldest", "current", or a month like 2026-08', 400);
    }

    const allocations = await allocatePayment(farmerId, amount, applyTo);

    const payment = await FarmerPayment.create({
      farmer: farmerId,
      amount,
      paidAt: body.paidAt ? new Date(body.paidAt) : new Date(),
      method: body.method || 'cash',
      reference: body.reference,
      notes: body.notes,
      allocations,
      createdBy: user!.id,
    });

    // Balance, per-entry paid flags and the monthly ledger all follow from the
    // rows, so they are rebuilt rather than nudged.
    const summary = await recomputeFarmerTotals(farmerId);

    return NextResponse.json(
      { status: true, message: 'Payment recorded', data: { payment, summary } },
      { status: 201 }
    );
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
