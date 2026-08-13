import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { User } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { setLoginPassword } from '@/lib/create-login';
import { MANAGER_ROLES } from '@/lib/constants';

async function load(id: string) {
  if (!mongoose.isValidObjectId(id)) return null;
  return User.findOne({ _id: id, role: 'franchise' });
}

export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();
    const doc = await load((await ctx.params).id);
    return doc ? ok(doc, 'Fetched') : fail('Not found', 404);
  } catch (error: any) {
    return fail(error.message);
  }
}

async function update(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    const doc = await load(id);
    if (!doc) return fail('Not found', 404);

    const { name, email, phone, password, isActive } = await request.json();
    if (name !== undefined) doc.name = name;
    if (email !== undefined) doc.email = email || undefined;
    if (phone !== undefined) doc.phone = phone || undefined;
    if (isActive !== undefined) doc.isActive = isActive;
    await doc.save();

    // Password lives in the credential record too, or the change silently
    // applies to nothing.
    if (password) await setLoginPassword(doc._id, password);

    return ok(doc, 'Updated');
  } catch (error: any) {
    return fail(error.message, 400);
  }
}

export const PUT = update;
export const PATCH = update;

export async function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    const doc = await load(id);
    if (!doc) return fail('Not found', 404);

    doc.isActive = false;
    await doc.save();
    return ok({ _id: id }, 'Deactivated');
  } catch (error: any) {
    return fail(error.message);
  }
}
