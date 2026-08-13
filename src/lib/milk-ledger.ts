import { MilkCollection } from '@/lib/models';

/** Every collection for one farmer, with the totals the payments page shows. */
export async function farmerLedger(farmerId: unknown) {
  const collections = await MilkCollection.find({ farmer: farmerId })
    .sort({ collectionDate: -1 })
    .lean();

  const summary = collections.reduce(
    (acc: any, c: any) => {
      const amount = Number(c.totalAmount) || 0;
      acc.totalQty += Number(c.quantity) || 0;
      acc.totalAmount += amount;
      acc.fatSum += Number(c.fatPercentage) || 0;
      if (c.isPaid) acc.paidAmount += amount;
      else acc.pendingAmount += amount;
      return acc;
    },
    { totalQty: 0, totalAmount: 0, fatSum: 0, paidAmount: 0, pendingAmount: 0 }
  );

  return {
    collections,
    summary: {
      totalQty: summary.totalQty,
      totalAmount: summary.totalAmount,
      avgFat: collections.length ? summary.fatSum / collections.length : 0,
      paidAmount: summary.paidAmount,
      pendingAmount: summary.pendingAmount,
    },
  };
}

/** Inclusive start / exclusive end of a calendar month. */
export function monthRange(month: number, year: number) {
  return { start: new Date(year, month - 1, 1), end: new Date(year, month, 1) };
}

export function monthKeyOf(month: number, year: number) {
  return `${year}-${String(month).padStart(2, '0')}`;
}
