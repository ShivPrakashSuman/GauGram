import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Farmer, User } from '@/lib/models';
import { ok, fail, requireUser, getOneHandler, deleteHandler, duplicateFail } from '@/lib/api-crud';
import {
  createLoginUser,
  setLoginPassword,
  isPlaceholderEmail,
  isValidEmail,
  normalizeEmail,
  phoneLoginEmail,
} from '@/lib/create-login';
import { MANAGER_ROLES } from '@/lib/constants';

export const GET = getOneHandler(Farmer, {}, MANAGER_ROLES);
export const DELETE = deleteHandler(Farmer, 'isDeleted', MANAGER_ROLES);

async function update(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Farmer not found', 404);

    const { password, ...profile } = await request.json();
    delete profile._id;
    delete profile.createdBy;

    const email = normalizeEmail(profile.email);
    if (email && !isValidEmail(email)) return fail(`"${profile.email}" is not a valid email address`, 400);
    // `undefined` is dropped from a $set, so removing an address takes a $unset —
    // otherwise the old one would silently survive the edit.
    const clearEmail = profile.email !== undefined && !email;
    profile.email = email;

    const farmer = await Farmer.findByIdAndUpdate(
      id,
      clearEmail ? { $set: profile, $unset: { email: '' } } : profile,
      { new: true, runValidators: true }
    );
    if (!farmer) return fail('Farmer not found', 404);

    // Setting a password here is the only way to give an existing farmer access —
    // most were imported without one. Create the account if it is still missing.
    if (password) {
      if (farmer.user) {
        await setLoginPassword(farmer.user, password);
      } else {
        const account = await createLoginUser({
          name: farmer.name,
          phone: farmer.phone,
          email: farmer.email,
          password,
          role: 'farmer',
        });
        farmer.user = account._id;
        await farmer.save();
      }
    }

    // Keep the account's contact details in step with the profile — the farmer
    // signs in against the account row, so an edit that stopped at the profile
    // left them typing a phone number the login no longer knows.
    if (farmer.user) {
      const contact: Record<string, unknown> = { name: farmer.name, phone: farmer.phone };
      const current = await User.findById(farmer.user).select('email').lean<{ email?: string }>();
      if (email) {
        contact.email = email;
      } else if (isPlaceholderEmail(current?.email) && farmer.phone) {
        // Still no real address: keep the phone-derived login handle pointing at
        // the current number. A blank is never pushed over an address the farmer
        // added themselves.
        contact.email = phoneLoginEmail(farmer.phone);
      }
      await User.findByIdAndUpdate(farmer.user, contact, { runValidators: true });
    }

    return ok(farmer, password ? 'Farmer updated and login password set' : 'Farmer updated');
  } catch (error: any) {
    if (error?.code === 11000) return duplicateFail(error);
    return fail(error.message, 400);
  }
}

export const PUT = update;
export const PATCH = update;
