import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { MonthlyNotificationLog } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { deliver } from '@/lib/notify-channels';
import { Customer, Employee, Farmer } from '@/lib/models';
import { MANAGER_ROLES } from '@/lib/constants';

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Log entry not found', 404);

    const log = await MonthlyNotificationLog.findById(id);
    if (!log) return fail('Log entry not found', 404);

    // Look the recipient up again rather than trusting a stale address.
    const Model = log.recipientType === 'farmer' ? Farmer
      : log.recipientType === 'employee' ? Employee
      : Customer;
    const person: any = await Model.findById(log.recipientId)
      .populate?.('user', 'name email phone')
      .lean?.() ?? null;

    const email = person?.email || person?.user?.email;
    const phone = person?.phone || person?.user?.phone;

    const [result] = await deliver({
      email,
      phone,
      subject: `Reminder — ${log.monthKey}`,
      message: log.message || 'You have a pending statement.',
    });

    log.status = result.sent ? 'sent' : 'failed';
    log.error = result.error;
    log.channel = result.channel;
    if (result.sent) log.sentAt = new Date();
    await log.save();

    return ok(log, result.sent ? 'Resent' : `Not resent — ${result.error}`);
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
