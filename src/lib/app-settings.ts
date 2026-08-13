import { connectDB } from '@/lib/db';
import { AppSetting } from '@/lib/models';

/**
 * Server-side reader for the dashboard's Settings screen.
 *
 * The screen offered fields that nothing read — a Razorpay key typed there had
 * no effect because the code only ever looked at `process.env`. These helpers
 * make the saved values the source of truth, with the environment as a fallback
 * so an existing deployment keeps working unchanged.
 */
export async function readSettings(keys: string[]): Promise<Record<string, unknown>> {
  await connectDB();
  const rows = await AppSetting.find({ key: { $in: keys } }, { key: 1, value: 1 }).lean();
  const out: Record<string, unknown> = {};
  for (const r of rows as { key: string; value: unknown }[]) {
    if (r.value !== undefined && r.value !== null && r.value !== '') out[r.key] = r.value;
  }
  return out;
}

export async function readSetting(key: string) {
  return (await readSettings([key]))[key];
}

export function asBool(value: unknown, fallback: boolean) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  return ['true', '1', 'yes', 'on'].includes(String(value).toLowerCase());
}

export function asNumber(value: unknown, fallback: number) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export interface PaymentConfig {
  /** Public key — safe to hand to the browser. */
  keyId?: string;
  /** Never leaves the server, and never lives in the database. */
  keySecret?: string;
  ready: boolean;
  codEnabled: boolean;
  currency: string;
}

/**
 * Razorpay needs two values with very different sensitivities:
 *
 *  - the **Key ID** is public (the checkout script needs it in the page), so an
 *    admin can paste it into Settings;
 *  - the **Key Secret** signs payment confirmations. Anyone holding it can forge
 *    a "paid" callback, so it stays in the environment only — out of the
 *    database, out of backups, out of any API response.
 */
export async function paymentConfig(): Promise<PaymentConfig> {
  const s = await readSettings(['razorpay_key_id', 'cod_enabled', 'currency']);

  const keyId = (s.razorpay_key_id as string) || process.env.RAZORPAY_KEY_ID || undefined;
  const keySecret = process.env.RAZORPAY_KEY_SECRET || undefined;

  return {
    keyId,
    keySecret,
    ready: Boolean(keyId && keySecret),
    codEnabled: asBool(s.cod_enabled, true),
    currency: (s.currency as string) || 'INR',
  };
}
