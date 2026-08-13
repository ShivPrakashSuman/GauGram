import { connectDB } from '@/lib/db';
import { MilkCollection } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { MANAGER_ROLES } from '@/lib/constants';

// Today's intake, split by session, so the page can total the day at a glance.
export async function GET(request: Request) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { searchParams } = new URL(request.url);
    const day = searchParams.get('date') ? new Date(searchParams.get('date')!) : new Date();
    const start = new Date(day);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    const rows = await MilkCollection.aggregate([
      { $match: { collectionDate: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: '$session',
          totalQuantity: { $sum: '$quantity' },
          totalAmount: { $sum: '$totalAmount' },
          entries: { $sum: 1 },
        },
      },
      { $project: { _id: 0, session: '$_id', totalQuantity: 1, totalAmount: 1, entries: 1 } },
    ]);

    return ok(rows, 'Fetched');
  } catch (error: any) {
    return fail(error.message);
  }
}
