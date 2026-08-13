import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Employee, User } from '@/lib/models';
import { ok, fail, requireUser, getOneHandler, deleteHandler } from '@/lib/api-crud';
import { setLoginPassword } from '@/lib/create-login';
import { MANAGER_ROLES } from '@/lib/constants';

export const GET = getOneHandler(Employee, {
  populate: [{ path: 'user', select: 'name email phone avatar' }],
}, MANAGER_ROLES);
export const DELETE = deleteHandler(Employee, 'status', MANAGER_ROLES);

async function update(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Employee not found', 404);

    const { password, name, email, phone, ...profile } = await request.json();
    delete profile._id;
    delete profile.createdBy;

    const employee = await Employee.findByIdAndUpdate(id, profile, {
      new: true,
      runValidators: true,
    });
    if (!employee) return fail('Employee not found', 404);

    // Name, contact and password live on the account, not the profile row, so
    // edits to them have to be forwarded or they silently do nothing.
    const accountEdits: Record<string, unknown> = {};
    if (name) accountEdits.name = name;
    if (email !== undefined) accountEdits.email = email || undefined;
    if (phone !== undefined) accountEdits.phone = phone || undefined;
    if (employee.user && Object.keys(accountEdits).length) {
      await User.findByIdAndUpdate(employee.user, accountEdits, { runValidators: true });
    }
    if (password && employee.user) await setLoginPassword(employee.user, password);

    return ok(employee, password ? 'Employee updated and password set' : 'Employee updated');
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
