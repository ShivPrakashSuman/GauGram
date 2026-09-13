import mongoose from 'mongoose';
import { CustomerDelivery, CustomerPayment } from '@/lib/models';
import { monthKeyOfDate, monthLabel } from '@/lib/month-key';
import { planAllocation, round2 } from '@/lib/payment-plan';

// Shared with the farmer ledger, which speaks the same month-key language.
export { monthLabel };
export const monthKeyOf = monthKeyOfDate;

/** Only confirmed money counts; a pending online payment is not yet received. */
const COUNTED = { status: 'success' as const, archivedAt: null };

/** Cleared months leave the live ledger entirely — both what was billed and what
 *  was paid — otherwise the leftover payments keep cancelling a debt that has
 *  already been settled and removed. */
const LIVE = { archivedAt: null };

export interface MonthRow {
  monthKey: string;
  label: string;
  billed: number;
  paid: number;
  outstanding: number;
  /** Same figure as `outstanding`, under the name every khata screen shares. */
  due: number;
  status: 'paid' | 'partial' | 'unpaid';
  entries: number;
}

/**
 * The month a payment settles.
 *
 * Allocations say so outright. Rows written before allocations existed fall back
 * to their `monthKey`, and then to the month the money arrived in — which is
 * what happens when cash is handed over at the counter with nothing said.
 */
const PAYMENT_MONTH = {
  $ifNull: [
    '$allocations.monthKey',
    { $ifNull: ['$monthKey', { $dateToString: { format: '%Y-%m', date: '$paidAt' } }] },
  ],
};

/** Payments split into their per-month pieces, one row per allocation. */
function paymentMonthPipeline(match: Record<string, unknown>) {
  return [
    { $match: match },
    { $unwind: { path: '$allocations', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        customer: 1,
        monthKey: PAYMENT_MONTH,
        amount: { $ifNull: ['$allocations.amount', '$amount'] },
      },
    },
  ];
}

function emptyMonth(monthKey: string): MonthRow {
  return {
    monthKey,
    label: monthLabel(monthKey),
    billed: 0,
    paid: 0,
    outstanding: 0,
    due: 0,
    status: 'paid',
    entries: 0,
  };
}

/**
 * The whole khata for one customer, month by month.
 *
 * Everything is derived from the delivery and payment rows rather than kept in a
 * running total, so a corrected entry or a deleted payment can never leave the
 * balance disagreeing with the history behind it.
 *
 * `excludePaymentId` leaves one payment out, which is how an edit works out
 * where the new amount should land without counting the old one twice.
 */
export async function customerLedger(
  customerId: string | mongoose.Types.ObjectId,
  options: { excludePaymentId?: string } = {}
) {
  const id = new mongoose.Types.ObjectId(String(customerId));
  const paymentMatch: Record<string, unknown> = { customer: id, ...COUNTED };
  if (options.excludePaymentId && mongoose.isValidObjectId(options.excludePaymentId)) {
    paymentMatch._id = { $ne: new mongoose.Types.ObjectId(options.excludePaymentId) };
  }

  const [billedByMonth, paidByMonth] = await Promise.all([
    CustomerDelivery.aggregate([
      { $match: { customer: id, ...LIVE } },
      { $group: { _id: '$monthKey', billed: { $sum: '$totalAmount' }, entries: { $sum: 1 } } },
    ]),
    CustomerPayment.aggregate([
      ...paymentMonthPipeline(paymentMatch),
      { $group: { _id: '$monthKey', paid: { $sum: '$amount' } } },
    ]),
  ]);

  const billedMap = new Map(billedByMonth.map((r: any) => [r._id as string, r]));
  const paidMap = new Map(paidByMonth.map((r: any) => [r._id as string, r.paid as number]));

  const currentKey = monthKeyOfDate();
  const months: MonthRow[] = [...new Set([...billedMap.keys(), ...paidMap.keys(), currentKey])]
    .sort()
    .reverse()
    .map((monthKey) => {
      const billed = round2(billedMap.get(monthKey)?.billed ?? 0);
      const paid = round2(paidMap.get(monthKey) ?? 0);
      const outstanding = round2(billed - paid);
      return {
        monthKey,
        label: monthLabel(monthKey),
        billed,
        paid,
        outstanding,
        due: outstanding,
        status: outstanding <= 0 ? 'paid' : paid > 0 ? 'partial' : 'unpaid',
        entries: billedMap.get(monthKey)?.entries ?? 0,
      } as MonthRow;
    });

  const totalBilled = round2(months.reduce((s, m) => s + m.billed, 0));
  const totalPaid = round2(months.reduce((s, m) => s + m.paid, 0));
  const currentMonth = months.find((m) => m.monthKey === currentKey) ?? emptyMonth(currentKey);
  // What was already owed when this month started — the figure a customer
  // argues about, and the one a reminder has to lead with.
  const previousDue = round2(
    months.filter((m) => m.monthKey < currentKey).reduce((s, m) => s + m.outstanding, 0)
  );

  return {
    months,
    currentMonth,
    previousDue,
    summary: {
      totalBilled,
      totalPaid,
      // The number that actually matters: what the customer still owes overall.
      outstanding: round2(totalBilled - totalPaid),
      monthsTracked: months.length,
      currentMonthBilled: currentMonth.billed,
      currentMonthPaid: currentMonth.paid,
      currentMonthDue: currentMonth.outstanding,
      previousDue,
    },
  };
}

export type PaymentTarget = 'oldest' | 'current' | (string & {});

/**
 * Works out which months a customer's payment settles — oldest first by
 * default, so an old debt clears before this month's fresh bill.
 */
export async function allocateCustomerPayment(
  customerId: string | mongoose.Types.ObjectId,
  amount: number,
  applyTo: PaymentTarget = 'oldest',
  excludePaymentId?: string
) {
  const currentKey = monthKeyOfDate();
  if (applyTo && applyTo !== 'oldest') return planAllocation([], amount, applyTo, currentKey);

  const { months } = await customerLedger(customerId, { excludePaymentId });
  return planAllocation(months, amount, applyTo, currentKey);
}

/** Outstanding for every customer, for the admin's overview screens. */
export async function allCustomerBalances() {
  const currentKey = monthKeyOfDate();

  const [billed, paid] = await Promise.all([
    CustomerDelivery.aggregate([
      { $match: LIVE },
      {
        $group: {
          _id: '$customer',
          billed: { $sum: '$totalAmount' },
          entries: { $sum: 1 },
          last: { $max: '$deliveryDate' },
          currentBilled: {
            $sum: { $cond: [{ $eq: ['$monthKey', currentKey] }, '$totalAmount', 0] },
          },
          previousBilled: {
            $sum: { $cond: [{ $lt: ['$monthKey', currentKey] }, '$totalAmount', 0] },
          },
        },
      },
    ]),
    CustomerPayment.aggregate([
      ...paymentMonthPipeline(COUNTED),
      {
        $group: {
          _id: '$customer',
          paid: { $sum: '$amount' },
          currentPaid: { $sum: { $cond: [{ $eq: ['$monthKey', currentKey] }, '$amount', 0] } },
          previousPaid: { $sum: { $cond: [{ $lt: ['$monthKey', currentKey] }, '$amount', 0] } },
        },
      },
    ]),
    // `lastPaidAt` is read off the payment rows themselves rather than the
    // allocation split, which has no date of its own.
  ]);

  const lastPaid = await CustomerPayment.aggregate([
    { $match: COUNTED },
    { $group: { _id: '$customer', lastPaidAt: { $max: '$paidAt' } } },
  ]);

  const billedMap = new Map(billed.map((r: any) => [String(r._id), r]));
  const paidMap = new Map(paid.map((r: any) => [String(r._id), r]));
  const lastPaidMap = new Map(lastPaid.map((r: any) => [String(r._id), r.lastPaidAt]));

  // A customer who only ever paid (an advance, or a refund correction) has no
  // delivery rows at all, and used to fall out of this list entirely.
  const ids = new Set([...billedMap.keys(), ...paidMap.keys()]);

  return [...ids].map((customerId) => {
    const b = billedMap.get(customerId);
    const p = paidMap.get(customerId);
    const totalBilled = round2(b?.billed ?? 0);
    const totalPaid = round2(p?.paid ?? 0);
    return {
      customerId,
      billed: totalBilled,
      paid: totalPaid,
      outstanding: round2(totalBilled - totalPaid),
      currentDue: round2((b?.currentBilled ?? 0) - (p?.currentPaid ?? 0)),
      previousDue: round2((b?.previousBilled ?? 0) - (p?.previousPaid ?? 0)),
      entries: b?.entries ?? 0,
      lastDeliveryAt: b?.last ?? null,
      lastPaidAt: lastPaidMap.get(customerId) ?? null,
    };
  });
}
