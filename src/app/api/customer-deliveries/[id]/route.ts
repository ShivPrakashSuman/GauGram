import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { CustomerDelivery } from '@/lib/models';
import { MANAGER_ROLES } from '@/lib/constants';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { monthKeyOf } from '@/lib/customer-ledger';

export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();
    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Entry not found', 404);
    const doc = await CustomerDelivery.findById(id).populate('customer', 'name phone').lean();
    return doc ? ok(doc, 'Fetched') : fail('Entry not found', 404);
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
    if (!mongoose.isValidObjectId(id)) return fail('Entry not found', 404);

    const body = await request.json();
    const update: any = {};

    if (Array.isArray(body.items)) {
      const items = body.items.map((line: any) => {
        const qty = Number(line.qty);
        const rate = Number(line.rate);
        return { ...line, qty, rate, amount: Math.round(qty * rate * 100) / 100 };
      });
      update.items = items;
      update.totalAmount = Math.round(items.reduce((s: number, i: any) => s + i.amount, 0) * 100) / 100;
    }
    if (body.deliveryDate) {
      update.deliveryDate = new Date(body.deliveryDate);
      // Moving an entry to another date moves which month it is billed in.
      update.monthKey = monthKeyOf(update.deliveryDate);
    }
    if (body.notes !== undefined) update.notes = body.notes;

    const doc = await CustomerDelivery.findByIdAndUpdate(id, update, { new: true, runValidators: true });
    return doc ? ok(doc, 'Entry updated') : fail('Entry not found', 404);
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
    if (!mongoose.isValidObjectId(id)) return fail('Entry not found', 404);
    const doc = await CustomerDelivery.findByIdAndDelete(id);
    return doc ? ok({ _id: id }, 'Entry deleted') : fail('Entry not found', 404);
  } catch (error: any) {
    return fail(error.message);
  }
}
