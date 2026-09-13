import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { MilkCollection } from '@/lib/models';
import { buildListQuery, paginationOf, ok, fail, requireUser } from '@/lib/api-crud';
import { monthRange, monthKeyOf, recomputeFarmerTotals } from '@/lib/milk-ledger';
import { priceCollection } from '@/lib/milk-pricing';
import { MANAGER_ROLES } from '@/lib/constants';

export async function GET(request: Request) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { page, limit, sort, filter, searchParams } = buildListQuery(request, {
      searchFields: ['collectionNumber', 'notes'],
      filterFields: ['farmer', 'session', 'isPaid'],
      defaultSort: 'collectionDate',
    });

    // The page filters by calendar month rather than a raw date range.
    const month = Number(searchParams.get('month'));
    const year = Number(searchParams.get('year'));
    if (month && year) {
      const { start, end } = monthRange(month, year);
      filter.collectionDate = { $gte: start, $lt: end };
    }

    const [items, total] = await Promise.all([
      MilkCollection.find(filter)
        .populate('farmer', 'name village phone balance')
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      MilkCollection.countDocuments(filter),
    ]);

    return ok(items, 'Fetched', { pagination: paginationOf(total, page, limit) });
  } catch (error: any) {
    return fail(error.message);
  }
}

export async function POST(request: Request) {
  try {
    const { user, res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const body = await request.json();
    // Price is frozen at entry so a later rate change never rewrites history —
    // and it is computed here, from the same helper the form previews with, so
    // the saved amount can never disagree with the amount that was shown.
    const priced = priceCollection(body);
    if (priced.quantity <= 0) return fail('Enter a quantity above zero', 400);
    if (priced.ratePerLiter <= 0) {
      return fail(
        priced.pricingType === 'fixed'
          ? 'Enter the fixed price per litre'
          : 'Enter the rate per FAT point',
        400
      );
    }

    const collectionDate = body.collectionDate ? new Date(body.collectionDate) : new Date();

    const entry = await MilkCollection.create({
      ...body,
      ...priced,
      collectionDate,
      collectionNumber: body.collectionNumber || `MC-${Date.now()}`,
      paymentMonth: monthKeyOf(collectionDate.getMonth() + 1, collectionDate.getFullYear()),
      createdBy: user!.id,
    });

    await recomputeFarmerTotals(entry.farmer);

    return NextResponse.json({ status: true, message: 'Collection recorded', data: entry }, { status: 201 });
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
