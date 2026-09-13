import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { MilkCollection } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { recomputeFarmerTotals, monthKeyOf } from '@/lib/milk-ledger';
import { priceCollection } from '@/lib/milk-pricing';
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
    const priced = priceCollection(body);
    if (priced.quantity <= 0) return fail('Enter a quantity above zero', 400);
    if (priced.ratePerLiter <= 0) {
      return fail(
        priced.pricingType === 'fixed'
          ? 'Enter the fixed price per litre'
          : 'Enter the rate per FAT point',
        400
      );
    }

    const collectionDate = body.collectionDate ? new Date(body.collectionDate) : undefined;

    const doc = await MilkCollection.findByIdAndUpdate(
      id,
      {
        ...body,
        ...priced,
        ...(collectionDate
          ? {
              collectionDate,
              paymentMonth: monthKeyOf(collectionDate.getMonth() + 1, collectionDate.getFullYear()),
            }
          : {}),
      },
      { new: true, runValidators: true }
    );

    // Both farmers are recomputed when an entry is moved between them, so
    // neither is left carrying the other's milk.
    await recomputeFarmerTotals(doc!.farmer);
    if (String((before as any).farmer) !== String(doc!.farmer)) {
      await recomputeFarmerTotals((before as any).farmer);
    }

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

    await recomputeFarmerTotals(doc.farmer);

    return ok({ _id: id }, 'Deleted');
  } catch (error: any) {
    return fail(error.message);
  }
}
