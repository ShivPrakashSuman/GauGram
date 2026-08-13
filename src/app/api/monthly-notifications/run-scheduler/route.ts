import { connectDB } from '@/lib/db';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { queueMonthly, type Audience } from '@/lib/monthly-notify';
import { readSettings, asBool, asNumber } from '@/lib/app-settings';
import { MANAGER_ROLES } from '@/lib/constants';

const ALL: Audience[] = ['farmer', 'customer', 'employee'];
// Runs the monthly batch only on its scheduled day of the month, so a stray
// click mid-month does not blast everyone. ?force=true overrides.
export async function POST(request: Request) {
  try {
    const { user, res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const force = new URL(request.url).searchParams.get('force') === 'true';
    const today = new Date();

    // Both come from Settings → Notifications, so the schedule is editable
    // without a redeploy.
    const s = await readSettings(['monthly_notify_enabled', 'monthly_notify_day']);
    const RUN_ON_DAY = asNumber(s.monthly_notify_day, Number(process.env.MONTHLY_NOTIFY_DAY) || 1);

    if (!force && !asBool(s.monthly_notify_enabled, true)) {
      return ok({ ran: false }, 'Automatic monthly notifications are switched off in settings');
    }

    if (!force && today.getDate() !== RUN_ON_DAY) {
      return ok(
        { ran: false, scheduledDay: RUN_ON_DAY },
        `Scheduler runs on day ${RUN_ON_DAY} of each month`
      );
    }

    const monthKey = today.toISOString().slice(0, 7);
    const result = await queueMonthly(monthKey, ALL, user!.id);
    return ok(
      { ran: true, ...result },
      `Scheduler executed — ${result.sent} sent, ${result.failed} failed`
    );
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
