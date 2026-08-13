import { Customer, Employee, Farmer, MonthlyNotificationLog, User } from '@/lib/models';
import { readSettings } from '@/lib/app-settings';
import { deliver, renderTemplate, channelStatus } from '@/lib/notify-channels';
import { customerLedger, monthLabel } from '@/lib/customer-ledger';

export type Audience = 'farmer' | 'customer' | 'employee';

export { channelStatus };

const FALLBACK_TEMPLATE: Record<Audience, string> = {
  farmer: 'Hello {name}, your milk payment balance with {business} is ₹{amount} for {month}.',
  customer: 'Hello {name}, your {business} account for {month} shows ₹{amount} outstanding.',
  employee: 'Hello {name}, your {business} salary statement for {month} is ready.',
};

const TEMPLATE_KEY: Record<Audience, string> = {
  farmer: 'monthly_notify_template_farmer',
  customer: 'monthly_notify_template_customer',
  employee: 'monthly_notify_template_employee',
};

const MESSAGE_TYPE: Record<Audience, string> = {
  farmer: 'milk_summary',
  customer: 'billing',
  employee: 'salary',
};

interface Recipient {
  id: unknown;
  userId?: unknown;
  name: string;
  email?: string;
  phone?: string;
  amount: number;
}

async function recipientsFor(audience: Audience): Promise<Recipient[]> {
  if (audience === 'farmer') {
    const rows = await Farmer.find({ isDeleted: { $ne: true }, status: 'active' })
      .select('name user balance email phone')
      .lean();
    return rows.map((r: any) => ({
      id: r._id,
      userId: r.user,
      name: r.name,
      email: r.email,
      phone: r.phone,
      amount: Math.round(r.balance ?? 0),
    }));
  }

  if (audience === 'employee') {
    const rows = await Employee.find({ status: { $ne: 'inactive' } })
      .populate('user', 'name email phone')
      .select('user designation salary')
      .lean();
    return rows.map((r: any) => ({
      id: r._id,
      userId: r.user?._id,
      name: r.user?.name || r.designation || 'Employee',
      email: r.user?.email,
      phone: r.user?.phone,
      amount: Math.round(r.salary ?? 0),
    }));
  }

  const rows = await Customer.find({ status: { $ne: 'inactive' } })
    .select('name user userId email phone')
    .lean();

  // The amount a customer sees has to be their real khata balance, not a guess.
  return Promise.all(
    rows.map(async (r: any) => ({
      id: r._id,
      userId: r.user ?? r.userId,
      name: r.name,
      email: r.email,
      phone: r.phone,
      amount: Math.round((await customerLedger(r._id)).summary.outstanding),
    }))
  );
}

/**
 * Builds and sends the month's messages, one log row per recipient per channel.
 *
 * A row is only marked `sent` once a provider accepted the message; when nothing
 * is configured it is recorded as `failed` with the reason, so the dashboard's
 * counts describe what really happened rather than what was attempted.
 */
export async function queueMonthly(monthKey: string, audiences: Audience[], createdBy: string) {
  const settings = await readSettings([
    ...Object.values(TEMPLATE_KEY),
    'business_name',
  ]);
  const business = (settings.business_name as string) || 'GauGram';
  const label = monthLabel(monthKey);

  let sent = 0;
  let failed = 0;
  let skipped = 0;

  for (const audience of audiences) {
    const template = settings[TEMPLATE_KEY[audience]] as string | undefined;

    for (const r of await recipientsFor(audience)) {
      // Nothing to say to a customer who owes nothing.
      if (audience === 'customer' && r.amount <= 0) {
        skipped++;
        continue;
      }

      const message = renderTemplate(
        template,
        { name: r.name, amount: r.amount, month: label, business },
        FALLBACK_TEMPLATE[audience]
      );
      const subject = `${business} — ${label}`;

      const results = await deliver({
        email: r.email,
        phone: r.phone,
        subject,
        message,
      });

      for (const result of results) {
        // One log row per channel, so a WhatsApp failure is visible even when
        // the email went through.
        const existing = await MonthlyNotificationLog.findOne({
          recipientType: audience,
          recipientId: r.id,
          monthKey,
          channel: result.channel,
        });

        const doc = {
          recipientType: audience,
          recipientId: r.id,
          userId: r.userId,
          channel: result.channel,
          monthKey,
          messageType: MESSAGE_TYPE[audience],
          message,
          status: result.sent ? 'sent' : 'failed',
          error: result.error,
          sentAt: result.sent ? new Date() : undefined,
          createdBy,
        };

        if (existing) await MonthlyNotificationLog.updateOne({ _id: existing._id }, doc);
        else await MonthlyNotificationLog.create(doc);

        if (result.sent) sent++;
        else failed++;
      }
    }
  }

  const channels = await channelStatus();
  return { sent, failed, skipped, channels };
}
