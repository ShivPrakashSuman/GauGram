import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Farmer, MilkCollection } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { MANAGER_ROLES } from '@/lib/constants';

export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();
    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Not found', 404);
    const doc = await MilkCollection.findById(id).populate('farmer', 'name village').lean();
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
    if (!mongoose.isValidObjectId(id)) return fail('Not found', 404);

    const before = await MilkCollection.findById(id).lean();
    if (!before) return fail('Not found', 404);

    const body = await request.json();
    const quantity = Number(body.quantity) || 0;
    const ratePerLiter = Number(body.ratePerLiter) || 0;
    const snfBonus = Number(body.snfBonus) || 0;
    const totalAmount = Number(body.totalAmount) || quantity * ratePerLiter + snfBonus;

    const doc = await MilkCollection.findByIdAndUpdate(
      id,
      { ...body, quantity, ratePerLiter, snfBonus, totalAmount },
      { new: true, runValidators: true }
    );

    // Move the farmer's running totals by the delta, not the new value.
    const prev: any = before;
    await Farmer.updateOne(
      { _id: doc!.farmer },
      {
        $inc: {
          totalMilkCollected: quantity - (Number(prev.quantity) || 0),
          balance: totalAmount - (Number(prev.totalAmount) || 0),
        },
      }
    );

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
    if (!mongoose.isValidObjectId(id)) return fail('Not found', 404);

    const doc = await MilkCollection.findByIdAndDelete(id);
    if (!doc) return fail('Not found', 404);

    await Farmer.updateOne(
      { _id: doc.farmer },
      { $inc: { totalMilkCollected: -(Number(doc.quantity) || 0), balance: -(Number(doc.totalAmount) || 0) } }
    );

    return ok({ _id: id }, 'Deleted');
  } catch (error: any) {
    return fail(error.message);
  }
}
