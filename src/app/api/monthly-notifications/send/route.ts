import { connectDB } from '@/lib/db';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { queueMonthly, type Audience } from '@/lib/monthly-notify';
import { MANAGER_ROLES } from '@/lib/constants';

const ALL: Audience[] = ['farmer', 'customer', 'employee'];

export async function POST(request: Request) {
  try {
    const { user, res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const body = await request.json().catch(() => ({}));
    const monthKey = body.month || new Date().toISOString().slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(monthKey)) return fail('month must look like 2026-08', 400);

    const audiences = (Array.isArray(body.types) && body.types.length ? body.types : ALL).filter(
      (t: string): t is Audience => ALL.includes(t as Audience)
    );

    const result = await queueMonthly(monthKey, audiences, user!.id);

    // Say plainly what happened rather than reporting success for messages that
    // never left the building.
    const message = result.sent
      ? `${result.sent} sent${result.failed ? `, ${result.failed} failed` : ''}`
      : result.failed
        ? `Nothing sent — ${result.channels.email.reason || result.channels.whatsapp.reason || 'delivery failed'}`
        : 'Nobody needed a message this month';

    return ok(result, message);
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
