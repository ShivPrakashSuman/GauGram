import { connectDB } from '@/lib/db';
import { Expense } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { rangeFromQuery, previousRange, bucketFormat } from '@/lib/date-range';
import { MANAGER_ROLES } from '@/lib/constants';

const LIVE = { isDeleted: { $ne: true } };

export async function GET(request: Request) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { start, end } = rangeFromQuery(request);
    const previous = previousRange(start, end);
    const format = bucketFormat(start, end);

    const [byCategory, trend, prior] = await Promise.all([
      Expense.aggregate([
        { $match: { ...LIVE, expenseDate: { $gte: start, $lte: end } } },
        { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
      // Day-by-day spend, so it can be drawn against revenue on one chart.
      Expense.aggregate([
        { $match: { ...LIVE, expenseDate: { $gte: start, $lte: end } } },
        {
          $group: {
            _id: { $dateToString: { format, date: '$expenseDate' } },
            total: { $sum: '$amount' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      // The same length of time immediately before, for a like-for-like compare.
      Expense.aggregate([
        { $match: { ...LIVE, expenseDate: { $gte: previous.start, $lte: previous.end } } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
    ]);

    const grandTotal = round2(byCategory.reduce((s, r: any) => s + (r.total || 0), 0));
    const count = byCategory.reduce((s, r: any) => s + (r.count || 0), 0);

    return ok(
      {
        byCategory,
        trend,
        grandTotal,
        count,
        average: count ? round2(grandTotal / count) : 0,
        previousTotal: round2(prior[0]?.total ?? 0),
        range: { from: start.toISOString(), to: end.toISOString() },
      },
      'Fetched'
    );
  } catch (error: any) {
    return fail(error.message);
  }
}

const round2 = (n: number) => Math.round(n * 100) / 100;
