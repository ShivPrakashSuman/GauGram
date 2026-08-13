import { connectDB } from '@/lib/db';
import { Expense } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { rangeFromQuery } from '@/lib/date-range';
import { MANAGER_ROLES } from '@/lib/constants';

export async function GET(request: Request) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { start, end } = rangeFromQuery(request);

    const byCategory = await Expense.aggregate([
      { $match: { isDeleted: { $ne: true }, expenseDate: { $gte: start, $lte: end } } },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]);

    const grandTotal = byCategory.reduce((s, r: any) => s + (r.total || 0), 0);
    return ok({ byCategory, grandTotal }, 'Fetched');
  } catch (error: any) {
    return fail(error.message);
  }
}
