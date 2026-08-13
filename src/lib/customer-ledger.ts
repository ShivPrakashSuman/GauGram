import mongoose from 'mongoose';
import { CustomerDelivery, CustomerPayment } from '@/lib/models';

export function monthKeyOf(date: Date | string = new Date()) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function monthLabel(monthKey: string) {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' });
}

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
  status: 'paid' | 'partial' | 'unpaid';
  entries: number;
}

/**
 * The whole khata for one customer, month by month.
 *
 * Everything is derived from the delivery and payment rows rather than kept in a
 * running total, so a corrected entry or a deleted payment can never leave the
 * balance disagreeing with the history behind it.
 */
export async function customerLedger(customerId: string | mongoose.Types.ObjectId) {
  const id = new mongoose.Types.ObjectId(String(customerId));

  const [billedByMonth, paidByMonth, totals] = await Promise.all([
    CustomerDelivery.aggregate([
      { $match: { customer: id, ...LIVE } },
      { $group: { _id: '$monthKey', billed: { $sum: '$totalAmount' }, entries: { $sum: 1 } } },
    ]),
    CustomerPayment.aggregate([
      { $match: { customer: id, ...COUNTED } },
      // Payments without a monthKey are treated as settling the month they were
      // made in, which is what happens at the counter.
      {
        $group: {
          _id: {
            $ifNull: ['$monthKey', { $dateToString: { format: '%Y-%m', date: '$paidAt' } }],
          },
          paid: { $sum: '$amount' },
        },
      },
    ]),
    Promise.all([
      CustomerDelivery.aggregate([
        { $match: { customer: id, ...LIVE } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      CustomerPayment.aggregate([
        { $match: { customer: id, ...COUNTED } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
    ]),
  ]);

  const billedMap = new Map(billedByMonth.map((r: any) => [r._id, r]));
  const paidMap = new Map(paidByMonth.map((r: any) => [r._id, r.paid]));

  const months: MonthRow[] = [...new Set([...billedMap.keys(), ...paidMap.keys()])]
    .sort()
    .reverse()
    .map((monthKey) => {
      const billed = billedMap.get(monthKey)?.billed ?? 0;
      const paid = paidMap.get(monthKey) ?? 0;
      const outstanding = Math.round((billed - paid) * 100) / 100;
      return {
        monthKey,
        label: monthLabel(monthKey),
        billed,
        paid,
        outstanding,
        status: outstanding <= 0 ? 'paid' : paid > 0 ? 'partial' : 'unpaid',
        entries: billedMap.get(monthKey)?.entries ?? 0,
      };
    });

  const totalBilled = totals[0][0]?.total ?? 0;
  const totalPaid = totals[1][0]?.total ?? 0;

  return {
    months,
    summary: {
      totalBilled,
      totalPaid,
      // The number that actually matters: what the customer still owes overall.
      outstanding: Math.round((totalBilled - totalPaid) * 100) / 100,
      monthsTracked: months.length,
    },
  };
}

/** Outstanding for every customer, for the admin's overview screen. */
export async function allCustomerBalances() {
  const [billed, paid] = await Promise.all([
    CustomerDelivery.aggregate([
      { $match: LIVE },
      { $group: { _id: '$customer', billed: { $sum: '$totalAmount' }, entries: { $sum: 1 }, last: { $max: '$deliveryDate' } } },
    ]),
    CustomerPayment.aggregate([
      { $match: COUNTED },
      { $group: { _id: '$customer', paid: { $sum: '$amount' }, lastPaidAt: { $max: '$paidAt' } } },
    ]),
  ]);

  const paidMap = new Map(paid.map((r: any) => [String(r._id), r]));
  return billed.map((r: any) => {
    const p = paidMap.get(String(r._id));
    const totalPaid = p?.paid ?? 0;
    return {
      customerId: String(r._id),
      billed: r.billed,
      paid: totalPaid,
      outstanding: Math.round((r.billed - totalPaid) * 100) / 100,
      entries: r.entries,
      lastDeliveryAt: r.last,
      lastPaidAt: p?.lastPaidAt ?? null,
    };
  });
}
