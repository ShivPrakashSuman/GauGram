import nodemailer from 'nodemailer';
import { readSettings, asBool } from '@/lib/app-settings';

export type Channel = 'email' | 'whatsapp' | 'in_app';

export interface DeliveryResult {
  channel: Channel;
  sent: boolean;
  error?: string;
}

/**
 * Credentials come from Settings → Notifications when present, and fall back to
 * environment variables. The email password and the Twilio token are secrets, so
 * `PUBLIC_GROUPS` in `/api/settings/public` deliberately excludes the
 * `notifications` group — they are readable by the server, never by a browser.
 */
async function config() {
  const s = await readSettings([
    'monthly_notify_email_enabled',
    'monthly_notify_whatsapp_enabled',
    'smtp_host',
    'smtp_port',
    'smtp_user',
    'smtp_password',
    'smtp_from',
    'twilio_sid',
    'twilio_auth',
    'twilio_whatsapp_from',
    'support_email',
    'business_name',
  ]);

  const smtp = {
    host: (s.smtp_host as string) || process.env.SMTP_HOST,
    port: Number(s.smtp_port ?? process.env.SMTP_PORT ?? 587),
    user: (s.smtp_user as string) || process.env.SMTP_USER,
    password: (s.smtp_password as string) || process.env.SMTP_PASSWORD,
    from:
      (s.smtp_from as string) ||
      process.env.SMTP_FROM ||
      (s.support_email as string) ||
      undefined,
  };

  const twilio = {
    sid: (s.twilio_sid as string) || process.env.TWILIO_SID,
    auth: (s.twilio_auth as string) || process.env.TWILIO_AUTH,
    from: (s.twilio_whatsapp_from as string) || process.env.TWILIO_WHATSAPP_FROM,
  };

  return {
    smtp,
    twilio,
    emailEnabled: asBool(s.monthly_notify_email_enabled, true) && Boolean(smtp.host && smtp.user),
    whatsappEnabled:
      asBool(s.monthly_notify_whatsapp_enabled, true) && Boolean(twilio.sid && twilio.auth && twilio.from),
    businessName: (s.business_name as string) || 'GauGram',
  };
}

/** Which channels are actually usable right now, for the dashboard to show. */
export async function channelStatus() {
  const c = await config();
  return {
    email: {
      enabled: c.emailEnabled,
      reason: c.emailEnabled ? undefined : 'Set SMTP host and user in Settings → Notifications',
    },
    whatsapp: {
      enabled: c.whatsappEnabled,
      reason: c.whatsappEnabled ? undefined : 'Set Twilio SID, token and WhatsApp number',
    },
  };
}

export async function sendEmail(to: string, subject: string, text: string): Promise<DeliveryResult> {
  const { smtp, businessName } = await config();
  if (!smtp.host || !smtp.user) {
    return { channel: 'email', sent: false, error: 'SMTP is not configured' };
  }
  try {
    const transport = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      // 465 is implicit TLS; 587 upgrades with STARTTLS.
      secure: smtp.port === 465,
      auth: { user: smtp.user, pass: smtp.password },
    });
    await transport.sendMail({
      from: `${businessName} <${smtp.from || smtp.user}>`,
      to,
      subject,
      text,
    });
    return { channel: 'email', sent: true };
  } catch (err: any) {
    return { channel: 'email', sent: false, error: err?.message || 'Email failed' };
  }
}

async function sendWhatsApp(phone: string, body: string): Promise<DeliveryResult> {
  const { twilio } = await config();
  if (!twilio.sid || !twilio.auth || !twilio.from) {
    return { channel: 'whatsapp', sent: false, error: 'WhatsApp is not configured' };
  }
  try {
    // Indian numbers are stored without a country code, so add one when missing.
    const digits = phone.replace(/\D/g, '');
    const to = `whatsapp:+${digits.length === 10 ? '91' + digits : digits}`;

    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${twilio.sid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${twilio.sid}:${twilio.auth}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          To: to,
          From: `whatsapp:${twilio.from.replace(/^whatsapp:/, '')}`,
          Body: body,
        }),
        signal: AbortSignal.timeout(20_000),
      }
    );

    const json = await res.json();
    if (!res.ok) return { channel: 'whatsapp', sent: false, error: json?.message || 'WhatsApp failed' };
    return { channel: 'whatsapp', sent: true };
  } catch (err: any) {
    return { channel: 'whatsapp', sent: false, error: err?.message || 'WhatsApp failed' };
  }
}

/**
 * Tries every enabled channel and reports what actually happened.
 *
 * Nothing here pretends: a message is only "sent" when the provider accepted
 * it, so the dashboard's sent/failed counts stay truthful.
 */
export async function deliver(input: {
  email?: string;
  phone?: string;
  subject: string;
  message: string;
}): Promise<DeliveryResult[]> {
  const c = await config();
  const out: DeliveryResult[] = [];

  if (c.emailEnabled && input.email) {
    out.push(await sendEmail(input.email, input.subject, input.message));
  }
  if (c.whatsappEnabled && input.phone) {
    out.push(await sendWhatsApp(input.phone, input.message));
  }

  if (!out.length) {
    out.push({
      channel: 'in_app',
      sent: false,
      error: !c.emailEnabled && !c.whatsappEnabled
        ? 'No delivery channel is configured'
        : 'This recipient has no email or phone on file',
    });
  }
  return out;
}

/**
 * Fills a template from Settings → Notifications.
 * `{name}`, `{amount}`, `{month}`, `{business}` are replaced; anything else is
 * left alone so an unknown placeholder is visible rather than silently blank.
 */
export function renderTemplate(
  template: string | undefined,
  vars: Record<string, string | number>,
  fallback: string
) {
  const body = (template || '').trim() || fallback;
  return body.replace(/\{(\w+)\}/g, (match, key) =>
    key in vars ? String(vars[key]) : match
  );
}
