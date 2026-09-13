import mongoose from 'mongoose';
import { Farmer, FarmerPayment, MilkCollection, MonthlyPaymentLedger } from '@/lib/models';
import { monthKeyOfDate, monthLabel, previousMonthKey } from '@/lib/month-key';
import { planAllocation, round2 } from '@/lib/payment-plan';

export interface FarmerMonthRow {
  monthKey: string;
  label: string;
  quantity: number;
  earned: number;
  paid: number;
  due: number;
  entries: number;
  status: 'paid' | 'partial' | 'unpaid';
}

function emptyMonth(monthKey: string): FarmerMonthRow {
  return {
    monthKey,
    label: monthLabel(monthKey),
    quantity: 0,
    earned: 0,
    paid: 0,
    due: 0,
    entries: 0,
    status: 'paid',
  };
}

/**
 * The month a collection belongs to.
 *
 * `paymentMonth` is written at entry time, but rows imported before that field
 * existed have none, so the collection date is the fallback — otherwise those
 * litres would silently drop out of every month.
 */
const COLLECTION_MONTH = {
  $ifNull: ['$paymentMonth', { $dateToString: { format: '%Y-%m', date: '$collectionDate' } }],
};

/**
 * A payment with no allocation settles the month it was made in — that is what
 * happens when someone just hands over cash without saying what it is for.
 */
const PAYMENT_MONTH = {
  $ifNull: ['$allocations.monthKey', { $dateToString: { format: '%Y-%m', date: '$paidAt' } }],
};

/** Payments split into their per-month pieces, one row per allocation. */
function paymentMonthPipeline(match: Record<string, unknown>) {
  return [
    { $match: match },
    {
      $unwind: {
        path: '$allocations',
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $project: {
        farmer: 1,
        monthKey: PAYMENT_MONTH,
        amount: { $ifNull: ['$allocations.amount', '$amount'] },
      },
    },
  ];
}

/**
 * One farmer's whole khata: what the milk earned, what has been handed over,
 * and what is left — month by month.
 *
 * Everything is derived from the collection and payment rows rather than read
 * off a running total, so a corrected entry or a deleted payment can never
 * leave the balance disagreeing with the history behind it.
 */
export async function farmerLedger(farmerId: unknown) {
  const id = new mongoose.Types.ObjectId(String(farmerId));

  const [collections, payments, earnedByMonth, paidByMonth] = await Promise.all([
    MilkCollection.find({ farmer: id }).sort({ collectionDate: -1 }).lean(),
    FarmerPayment.find({ farmer: id }).sort({ paidAt: -1 }).lean(),
    MilkCollection.aggregate([
      { $match: { farmer: id } },
      {
        $group: {
          _id: COLLECTION_MONTH,
          earned: { $sum: '$totalAmount' },
          quantity: { $sum: '$quantity' },
          entries: { $sum: 1 },
        },
      },
    ]),
    FarmerPayment.aggregate([
      ...paymentMonthPipeline({ farmer: id }),
      { $group: { _id: '$monthKey', paid: { $sum: '$amount' } } },
    ]),
  ]);

  const earnedMap = new Map(earnedByMonth.map((r: any) => [r._id as string, r]));
  const paidMap = new Map(paidByMonth.map((r: any) => [r._id as string, r.paid as number]));

  const currentKey = monthKeyOfDate();
  const months: FarmerMonthRow[] = [
    ...new Set([...earnedMap.keys(), ...paidMap.keys(), currentKey]),
  ]
    .sort()
    .reverse()
    .map((monthKey) => {
      const earned = round2(earnedMap.get(monthKey)?.earned ?? 0);
      const paid = round2(paidMap.get(monthKey) ?? 0);
      const due = round2(earned - paid);
      return {
        monthKey,
        label: monthLabel(monthKey),
        quantity: round2(earnedMap.get(monthKey)?.quantity ?? 0),
        earned,
        paid,
        due,
        entries: earnedMap.get(monthKey)?.entries ?? 0,
        status: due <= 0 ? 'paid' : paid > 0 ? 'partial' : 'unpaid',
      } as FarmerMonthRow;
    });

  const totalEarned = round2(months.reduce((s, m) => s + m.earned, 0));
  const totalPaid = round2(months.reduce((s, m) => s + m.paid, 0));
  const totalQty = round2(months.reduce((s, m) => s + m.quantity, 0));
  const fatEntries = collections.filter((c: any) => (Number(c.fatPercentage) || 0) > 0);

  const currentMonth = months.find((m) => m.monthKey === currentKey) ?? emptyMonth(currentKey);
  const prevKey = previousMonthKey(currentKey);
  const previousMonth = months.find((m) => m.monthKey === prevKey) ?? emptyMonth(prevKey);
  // Everything owed from before this month — last month plus anything older that
  // was never settled, which is the number the farmer actually asks about.
  const previousDue = round2(
    months.filter((m) => m.monthKey < currentKey).reduce((s, m) => s + m.due, 0)
  );

  return {
    collections,
    payments,
    months,
    currentMonth,
    previousMonth,
    previousDue,
    summary: {
      totalQty,
      totalAmount: totalEarned,
      avgFat: fatEntries.length
        ? round2(
            fatEntries.reduce((s: number, c: any) => s + (Number(c.fatPercentage) || 0), 0) /
              fatEntries.length
          )
        : 0,
      paidAmount: totalPaid,
      // What is still owed overall — the only number the cash box cares about.
      pendingAmount: round2(totalEarned - totalPaid),
      currentMonthEarned: currentMonth.earned,
      currentMonthPaid: currentMonth.paid,
      currentMonthDue: currentMonth.due,
      previousDue,
      monthsTracked: months.length,
    },
  };
}

/**
 * Current-month and carried-over dues for many farmers at once, for the list
 * screen. One aggregation each rather than a ledger per row.
 */
export async function farmerBalances(farmerIds: (string | mongoose.Types.ObjectId)[]) {
  const ids = farmerIds.map((f) => new mongoose.Types.ObjectId(String(f)));
  const currentKey = monthKeyOfDate();

  const [earned, paid] = await Promise.all([
    MilkCollection.aggregate([
      { $match: { farmer: { $in: ids } } },
      { $project: { farmer: 1, totalAmount: 1, quantity: 1, monthKey: COLLECTION_MONTH } },
      {
        $group: {
          _id: '$farmer',
          currentEarned: {
            $sum: { $cond: [{ $eq: ['$monthKey', currentKey] }, '$totalAmount', 0] },
          },
          currentQty: { $sum: { $cond: [{ $eq: ['$monthKey', currentKey] }, '$quantity', 0] } },
          previousEarned: {
            $sum: { $cond: [{ $lt: ['$monthKey', currentKey] }, '$totalAmount', 0] },
          },
          totalEarned: { $sum: '$totalAmount' },
        },
      },
    ]),
    FarmerPayment.aggregate([
      ...paymentMonthPipeline({ farmer: { $in: ids } }),
      {
        $group: {
          _id: '$farmer',
          currentPaid: { $sum: { $cond: [{ $eq: ['$monthKey', currentKey] }, '$amount', 0] } },
          previousPaid: { $sum: { $cond: [{ $lt: ['$monthKey', currentKey] }, '$amount', 0] } },
          totalPaid: { $sum: '$amount' },
        },
      },
    ]),
  ]);

  const earnedMap = new Map(earned.map((r: any) => [String(r._id), r]));
  const paidMap = new Map(paid.map((r: any) => [String(r._id), r]));
  const balances = new Map<
    string,
    {
      currentEarned: number;
      currentQty: number;
      currentPaid: number;
      currentDue: number;
      previousDue: number;
      totalDue: number;
    }
  >();

  for (const id of ids) {
    const key = String(id);
    const e = earnedMap.get(key);
    const p = paidMap.get(key);
    const currentEarned = round2(e?.currentEarned ?? 0);
    const currentPaid = round2(p?.currentPaid ?? 0);
    const previousDue = round2((e?.previousEarned ?? 0) - (p?.previousPaid ?? 0));
    balances.set(key, {
      currentEarned,
      currentQty: round2(e?.currentQty ?? 0),
      currentPaid,
      currentDue: round2(currentEarned - currentPaid),
      previousDue,
      totalDue: round2((e?.totalEarned ?? 0) - (p?.totalPaid ?? 0)),
    });
  }

  return balances;
}

export type PaymentTarget = 'oldest' | 'current' | (string & {});

/**
 * Decides which months a payment settles.
 *
 * `oldest` — the default and what actually happens at the counter — clears the
 * oldest unpaid month first and lets the rest run down the following months;
 * anything still left over sits against the current month as an advance, which
 * is how a farmer taking money mid-month is recorded. A specific month key
 * forces the whole amount onto that month instead.
 */
export async function allocatePayment(
  farmerId: unknown,
  amount: number,
  applyTo: PaymentTarget = 'oldest'
) {
  const currentKey = monthKeyOfDate();
  // A forced month needs no ledger read at all.
  if (applyTo && applyTo !== 'oldest') return planAllocation([], amount, applyTo, currentKey);

  const { months } = await farmerLedger(farmerId);
  return planAllocation(months, amount, applyTo, currentKey);
}

/**
 * Rewrites everything that is derived from a farmer's collections and payments:
 * the running totals on the farmer row, the per-entry paid flags, and the
 * monthly ledger the reports read.
 *
 * Called after every change to either side. Recomputing rather than nudging a
 * counter is what keeps the screens honest — the old `$inc` bookkeeping had
 * already drifted, because a fixed-price entry added ₹0 to the balance.
 */
export async function recomputeFarmerTotals(farmerId: unknown) {
  const id = new mongoose.Types.ObjectId(String(farmerId));
  const { months, summary } = await farmerLedger(id);

  await Farmer.updateOne(
    { _id: id },
    {
      $set: {
        totalMilkCollected: summary.totalQty,
        totalPaid: summary.paidAmount,
        balance: summary.pendingAmount,
      },
    }
  );

  for (const month of months) {
    // Within a month the oldest litres are settled first, so a part payment
    // shows against the days it actually covers.
    const entries = await MilkCollection.find({
      farmer: id,
      $expr: {
        $eq: [
          { $ifNull: ['$paymentMonth', { $dateToString: { format: '%Y-%m', date: '$collectionDate' } }] },
          month.monthKey,
        ],
      },
    })
      .sort({ collectionDate: 1, _id: 1 })
      .select('_id totalAmount isPaid')
      .lean();

    let covered = month.paid;
    const paidIds: mongoose.Types.ObjectId[] = [];
    const unpaidIds: mongoose.Types.ObjectId[] = [];
    for (const entry of entries as any[]) {
      const amount = Number(entry.totalAmount) || 0;
      if (covered + 0.001 >= amount) {
        covered -= amount;
        paidIds.push(entry._id);
      } else {
        unpaidIds.push(entry._id);
      }
    }

    if (paidIds.length) {
      await MilkCollection.updateMany(
        { _id: { $in: paidIds }, isPaid: { $ne: true } },
        { $set: { isPaid: true, paidAt: new Date() } }
      );
    }
    if (unpaidIds.length) {
      await MilkCollection.updateMany(
        { _id: { $in: unpaidIds }, isPaid: true },
        { $set: { isPaid: false }, $unset: { paidAt: '' } }
      );
    }

    if (month.entries || month.paid) {
      await MonthlyPaymentLedger.updateOne(
        { entityType: 'farmer', entityId: id, monthKey: month.monthKey },
        {
          $set: {
            totalAmount: month.earned,
            paidAmount: month.paid,
            status: month.status,
            ...(month.status === 'paid' ? { paidAt: new Date() } : {}),
          },
        },
        { upsert: true }
      );
    }
  }

  return summary;
}

/** Inclusive start / exclusive end of a calendar month. */
export function monthRange(month: number, year: number) {
  return { start: new Date(year, month - 1, 1), end: new Date(year, month, 1) };
}

export function monthKeyOf(month: number, year: number) {
  return `${year}-${String(month).padStart(2, '0')}`;
}
