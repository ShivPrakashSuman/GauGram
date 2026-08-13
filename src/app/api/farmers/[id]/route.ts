import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Farmer, User } from '@/lib/models';
import { ok, fail, requireUser, getOneHandler, deleteHandler } from '@/lib/api-crud';
import { createLoginUser, setLoginPassword } from '@/lib/create-login';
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

    const farmer = await Farmer.findByIdAndUpdate(id, profile, { new: true, runValidators: true });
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
      // Keep the account's contact details in step with the profile.
      await User.findByIdAndUpdate(farmer.user, { name: farmer.name, phone: farmer.phone });
    }

    return ok(farmer, password ? 'Farmer updated and login password set' : 'Farmer updated');
  } catch (error: any) {
    if (error?.code === 11000) {
      const field = Object.keys(error.keyPattern ?? {})[0] ?? 'value';
      return fail(`That ${field} is already in use`, 409);
    }
    return fail(error.message, 400);
  }
}

export const PUT = update;
export const PATCH = update;
