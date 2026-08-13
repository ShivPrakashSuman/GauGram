import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '@/lib/models';

/**
 * Farmers are signed up by an admin and typically have no email address at all.
 * better-auth identifies accounts by email, so one is derived from the phone
 * number; they still sign in by typing that phone number, which
 * `/api/auth/resolve-login` maps back to this address.
 */
export function phoneLoginEmail(phone: string) {
  return `${phone.replace(/\D/g, '')}@phone.gaugram.local`;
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
  const email =
    input.email?.trim().toLowerCase() ||
    (phoneRaw ? phoneLoginEmail(phoneRaw) : undefined);
  const phone = phoneRaw || undefined;

  if (email) {
    const clash = await User.findOne({ email, isDeleted: { $ne: true } });
    if (clash) throw new Error('Email already registered');
  }
  if (phone) {
    const clash = await User.findOne({ phone, isDeleted: { $ne: true } });
    if (clash) throw new Error('Phone already registered');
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
