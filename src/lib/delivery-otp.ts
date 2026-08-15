import { randomInt } from 'crypto';
import bcrypt from 'bcryptjs';
import { readSettings, asBool, asNumber } from '@/lib/app-settings';
import { deliver } from '@/lib/notify-channels';

export const OTP_LENGTH = 6;
/** Wrong codes allowed before the rider has to ask for a fresh one. */
export const MAX_ATTEMPTS = 5;
/** Stops a rider from re-sending in a loop and spamming the customer. */
export const RESEND_COOLDOWN_MS = 60_000;

export interface OtpConfig {
  enabled: boolean;
  ttlMinutes: number;
}

/**
 * `delivery_otp_*` live in the `delivery` settings group, which
 * `/api/settings/public` already exposes. That is deliberate — the flag is a
 * behaviour switch, not a secret, and the customer's order page needs it to
 * know whether to show the code panel at all.
 */
export async function otpConfig(): Promise<OtpConfig> {
  const s = await readSettings(['delivery_otp_enabled', 'delivery_otp_ttl_minutes']);
  return {
    enabled: asBool(s.delivery_otp_enabled, true),
    // Long enough to survive a slow delivery round, short enough that a code
    // read off an old email cannot close a delivery days later.
    ttlMinutes: Math.min(1440, Math.max(15, asNumber(s.delivery_otp_ttl_minutes, 180))),
  };
}

/** `randomInt` and not `Math.random()` — this code is a security control. */
export function generateOtp() {
  return String(randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, '0');
}

export async function hashOtp(code: string) {
  return bcrypt.hash(code, 10);
}

export async function compareOtp(code: string, hash: string) {
  return bcrypt.compare(code, hash);
}

export interface StoredOtp {
  code?: string;
  codeHash?: string;
  issuedAt?: Date | string;
  expiresAt?: Date | string;
  attempts?: number;
  verifiedAt?: Date | string;
  lastSentAt?: Date | string;
  sendCount?: number;
  channels?: string[];
}

export function isExpired(otp: StoredOtp | undefined | null, now = Date.now()) {
  if (!otp?.expiresAt) return true;
  return new Date(otp.expiresAt).getTime() <= now;
}

export function isVerified(otp: StoredOtp | undefined | null) {
  return Boolean(otp?.verifiedAt);
}

/** A live, unused code the rider can still be asked for. */
export function isActive(otp: StoredOtp | undefined | null, now = Date.now()) {
  return Boolean(otp?.codeHash) && !isVerified(otp) && !isExpired(otp, now) && (otp?.attempts ?? 0) < MAX_ATTEMPTS;
}

/**
 * What the dashboard is allowed to know about a code: enough to drive the UI,
 * never the digits themselves.
 */
export function otpStatus(otp: StoredOtp | undefined | null) {
  const now = Date.now();
  return {
    issued: Boolean(otp?.codeHash),
    verified: isVerified(otp),
    verifiedAt: otp?.verifiedAt ? new Date(otp.verifiedAt).toISOString() : undefined,
    expired: Boolean(otp?.codeHash) && isExpired(otp, now),
    expiresAt: otp?.expiresAt ? new Date(otp.expiresAt).toISOString() : undefined,
    attempts: otp?.attempts ?? 0,
    attemptsLeft: Math.max(0, MAX_ATTEMPTS - (otp?.attempts ?? 0)),
    lastSentAt: otp?.lastSentAt ? new Date(otp.lastSentAt).toISOString() : undefined,
    sendCount: otp?.sendCount ?? 0,
    channels: otp?.channels ?? [],
  };
}

/**
 * Pushes the code to the customer on whatever channel is configured.
 *
 * A failure here is reported, not swallowed: if neither email nor WhatsApp is
 * set up the caller needs to say so, because the customer can still read the
 * code off their own order page and that is the fallback the UI points them to.
 */
export async function sendOtpToCustomer(input: {
  code: string;
  orderNumber: string;
  email?: string;
  phone?: string;
  businessName?: string;
  ttlMinutes: number;
}) {
  const business = input.businessName || 'GauGram';
  const message =
    `Your ${business} delivery code for order ${input.orderNumber} is ${input.code}.\n` +
    `Share it with the delivery person only when you have received your order. ` +
    `It is valid for ${input.ttlMinutes} minutes.`;

  const results = await deliver({
    email: input.email,
    phone: input.phone,
    subject: `Delivery code for order ${input.orderNumber}`,
    message,
  });

  return {
    results,
    sentChannels: results.filter((r) => r.sent).map((r) => r.channel),
    delivered: results.some((r) => r.sent),
  };
}
