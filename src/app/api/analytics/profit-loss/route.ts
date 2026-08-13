import { connectDB } from '@/lib/db';
import { Expense, MilkCollection, Order } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { rangeFromQuery } from '@/lib/date-range';
import { MANAGER_ROLES } from '@/lib/constants';

export async function GET(request: Request) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { start, end } = rangeFromQuery(request);

    const [orders, expenses, milk] = await Promise.all([
      Order.aggregate([
        {
          $match: {
            isDeleted: { $ne: true },
            status: { $ne: 'Cancelled' },
            createdAt: { $gte: start, $lte: end },
          },
        },
        { $group: { _id: null, revenue: { $sum: '$total' }, orderCount: { $sum: 1 } } },
      ]),
      Expense.aggregate([
        { $match: { isDeleted: { $ne: true }, expenseDate: { $gte: start, $lte: end } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      MilkCollection.aggregate([
        { $match: { collectionDate: { $gte: start, $lte: end } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
    ]);

    const revenue = orders[0]?.revenue ?? 0;
    const expenseTotal = expenses[0]?.total ?? 0;
    // Milk bought from farmers is cost of goods, not an expense row — counting
    // only `expenses` here would overstate profit by the whole procurement bill.
    const milkProcurement = milk[0]?.total ?? 0;

    return ok(
      {
        revenue,
        expenses: expenseTotal,
        milkProcurement,
        profit: revenue - expenseTotal - milkProcurement,
        orderCount: orders[0]?.orderCount ?? 0,
      },
      'Fetched'
    );
  } catch (error: any) {
    return fail(error.message);
  }
}
