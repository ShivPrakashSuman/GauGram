import { connectDB } from '@/lib/db';
import { Order } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { rangeFromQuery } from '@/lib/date-range';
import { MANAGER_ROLES } from '@/lib/constants';

// Daily revenue across the selected range. `_id` is the bucket label the chart
// plots on the x-axis.
export async function GET(request: Request) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { start, end } = rangeFromQuery(request);
    const spanDays = (end.getTime() - start.getTime()) / 86_400_000;
    const format = spanDays > 92 ? '%Y-%m' : '%Y-%m-%d';

    const rows = await Order.aggregate([
      {
        $match: {
          isDeleted: { $ne: true },
          status: { $ne: 'Cancelled' },
          createdAt: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format, date: '$createdAt' } },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return ok(rows, 'Fetched');
  } catch (error: any) {
    return fail(error.message);
  }
}
