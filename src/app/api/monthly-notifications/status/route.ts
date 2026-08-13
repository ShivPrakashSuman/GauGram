import { connectDB } from '@/lib/db';
import { MonthlyNotificationLog } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { MANAGER_ROLES } from '@/lib/constants';

export async function GET(request: Request) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { searchParams } = new URL(request.url);
    const monthKey = searchParams.get('month') || new Date().toISOString().slice(0, 7);

    const rows = await MonthlyNotificationLog.aggregate([
      { $match: { monthKey } },
      { $group: { _id: '$status', n: { $sum: 1 } } },
    ]);

    const by = Object.fromEntries(rows.map((r: any) => [r._id, r.n]));
    const sent = by.sent ?? 0;
    const failed = by.failed ?? 0;
    const pending = by.pending ?? 0;

    return ok({ monthKey, sent, failed, pending, totalLogs: sent + failed + pending }, 'Fetched');
  } catch (error: any) {
    return fail(error.message);
  }
}
