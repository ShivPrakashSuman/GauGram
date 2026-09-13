import { connectDB } from '@/lib/db';
import { Expense, MilkCollection, Order } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { rangeFromQuery, previousRange } from '@/lib/date-range';
import { MANAGER_ROLES } from '@/lib/constants';

const LIVE_ORDERS = { isDeleted: { $ne: true }, status: { $ne: 'Cancelled' } };
const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Everything the profit figure is made of, for one period.
 *
 * Sales are counted when the bill is raised, not when the money arrives — a
 * counter sale put on a customer's khata is earned today and collected later,
 * and the same goes for milk, which is owed to the farmer the day it is
 * collected. That keeps a month's profit tied to the month's trade.
 */
async function statement(start: Date, end: Date) {
  const [revenue, byChannel, expenses, byCategory, milk] = await Promise.all([
    Order.aggregate([
      { $match: { ...LIVE_ORDERS, createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: null, total: { $sum: '$total' }, orders: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: { ...LIVE_ORDERS, createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: '$channel', total: { $sum: '$total' }, orders: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]),
    Expense.aggregate([
      { $match: { isDeleted: { $ne: true }, expenseDate: { $gte: start, $lte: end } } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Expense.aggregate([
      { $match: { isDeleted: { $ne: true }, expenseDate: { $gte: start, $lte: end } } },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]),
    MilkCollection.aggregate([
      { $match: { collectionDate: { $gte: start, $lte: end } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' }, litres: { $sum: '$quantity' } } },
    ]),
  ]);

  const revenueTotal = round2(revenue[0]?.total ?? 0);
  const expenseTotal = round2(expenses[0]?.total ?? 0);
  // Milk bought from farmers is cost of goods, not an expense row — counting
  // only `expenses` here would overstate profit by the whole procurement bill.
  const milkProcurement = round2(milk[0]?.total ?? 0);
  const profit = round2(revenueTotal - expenseTotal - milkProcurement);

  return {
    revenue: revenueTotal,
    orderCount: revenue[0]?.orders ?? 0,
    revenueByChannel: byChannel.map((c: any) => ({
      channel: c._id ?? 'online',
      total: round2(c.total),
      orders: c.orders,
    })),
    expenses: expenseTotal,
    expenseCount: expenses[0]?.count ?? 0,
    expensesByCategory: byCategory.map((c: any) => ({
      category: c._id ?? 'other',
      total: round2(c.total),
      count: c.count,
    })),
    milkProcurement,
    milkLitres: round2(milk[0]?.litres ?? 0),
    totalCost: round2(expenseTotal + milkProcurement),
    profit,
    // Margin answers "how much of every rupee taken is left over".
    margin: revenueTotal > 0 ? Math.round((profit / revenueTotal) * 1000) / 10 : 0,
  };
}

export async function GET(request: Request) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { start, end } = rangeFromQuery(request);
    const prior = previousRange(start, end);

    const [current, previous] = await Promise.all([
      statement(start, end),
      statement(prior.start, prior.end),
    ]);

    return ok(
      {
        ...current,
        previous,
        range: {
          from: start.toISOString(),
          to: end.toISOString(),
          days: Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000)),
          previousFrom: prior.start.toISOString(),
          previousTo: prior.end.toISOString(),
        },
      },
      'Fetched'
    );
  } catch (error: any) {
    return fail(error.message);
  }
}
