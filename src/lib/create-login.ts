import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '@/lib/models';

export const PHONE_EMAIL_DOMAIN = 'phone.gaugram.local';

/**
 * Farmers are signed up by an admin and typically have no email address at all.
 * better-auth identifies accounts by email, so one is derived from the phone
 * number; they still sign in by typing that phone number, which
 * `/api/auth/resolve-login` maps back to this address.
 */
export function phoneLoginEmail(phone: string) {
  return `${phone.replace(/\D/g, '')}@${PHONE_EMAIL_DOMAIN}`;
}

/**
 * True for the phone-derived address above. It is a login handle, not an inbox:
 * showing it back to someone looks like the system invented an email for them,
 * so every screen treats it as "no email on file" instead.
 */
export function isPlaceholderEmail(email?: string | null) {
  return !!email && email.trim().toLowerCase().endsWith(`@${PHONE_EMAIL_DOMAIN}`);
}

/** The address worth displaying — '' when only the placeholder is on file. */
export function realEmail(email?: string | null) {
  return !email || isPlaceholderEmail(email) ? '' : email.trim().toLowerCase();
}

export function normalizeEmail(email?: string | null) {
  return email?.trim().toLowerCase() || undefined;
}

// Deliberately loose: enough to catch a typo like "name@gmail" or a stray
// space, without rejecting an address a real mail server would accept.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(email: string) {
  return EMAIL_PATTERN.test(email);
}

/**
 * Creates a login-capable account.
 *
 * better-auth keeps credentials in a separate `account` document rather than on
 * the user row, so creating only a `users` record produces someone who exists
 * but can never sign in. Both halves are written here, with the same bcrypt hash
 * that `auth.ts` is configured to verify.
 */
export async function createLoginUser(input: {
  name: string;
  phone?: string;
  email?: string;
  password: string;
  role: string;
}) {
  const phoneRaw = input.phone?.trim();
  const typedEmail = normalizeEmail(input.email);
  if (typedEmail && (!isValidEmail(typedEmail) || isPlaceholderEmail(typedEmail))) {
    throw new Error(`"${input.email}" is not a valid email address`);
  }
  const email = typedEmail || (phoneRaw ? phoneLoginEmail(phoneRaw) : undefined);
  const phone = phoneRaw || undefined;

  if (email) {
    const clash = await User.findOne({ email, isDeleted: { $ne: true } });
    if (clash) throw new Error(`${realEmail(email) || phoneRaw} is already registered`);
  }
  if (phone) {
    const clash = await User.findOne({ phone, isDeleted: { $ne: true } });
    if (clash) throw new Error(`Phone ${phone} is already registered`);
  }

  const hash = await bcrypt.hash(input.password, 12);
  const user = await User.create({
    name: input.name,
    email,
    phone,
    password: hash,
    role: input.role,
    emailVerified: true,
    isActive: true,
  });

  await mongoose.connection.collection('account').insertOne({
    accountId: user._id.toHexString(),
    providerId: 'credential',
    userId: user._id,
    password: hash,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return user;
}

/**
 * Undoes `createLoginUser` when the profile it was created for could not be
 * saved. Without this a failed farmer insert left an account behind that no
 * dashboard screen lists and no one can clean up — the phone number then reads
 * as "already registered" on every retry.
 */
export async function deleteLoginUser(userId: mongoose.Types.ObjectId) {
  await User.deleteOne({ _id: userId });
  await mongoose.connection.collection('account').deleteMany({ userId });
}

/** Keeps the credential record in step when a password is changed. */
export async function setLoginPassword(userId: mongoose.Types.ObjectId, password: string) {
  const hash = await bcrypt.hash(password, 12);
  await User.findByIdAndUpdate(userId, { password: hash });
  await mongoose.connection.collection('account').updateOne(
    { userId, providerId: 'credential' },
    {
      $set: { password: hash, updatedAt: new Date() },
      $setOnInsert: { accountId: userId.toHexString(), createdAt: new Date() },
    },
    { upsert: true }
  );
}
