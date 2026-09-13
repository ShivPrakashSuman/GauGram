import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { StoreLocation } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { toStoreDoc, validateStoreCoords } from '@/lib/store-doc';
import { MANAGER_ROLES } from '@/lib/constants';

async function update(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Location not found', 404);

    // The deactivate action sends only { isActive: false }, so coordinates are
    // validated when present rather than demanded on every update.
    const body = toStoreDoc(await request.json());
    const coordError = validateStoreCoords(body);
    if (coordError) return fail(coordError, 400);

    const doc = await StoreLocation.findByIdAndUpdate(id, body, {
      new: true,
      runValidators: true,
    });
    return doc ? ok(doc, 'Updated') : fail('Location not found', 404);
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
    if (!mongoose.isValidObjectId(id)) return fail('Location not found', 404);

    const doc = await StoreLocation.findByIdAndUpdate(
      id,
      { isDeleted: true, isActive: false, deletedAt: new Date() },
      { new: true }
    );
    return doc ? ok({ _id: id }, 'Deleted') : fail('Location not found', 404);
  } catch (error: any) {
    return fail(error.message);
  }
}
