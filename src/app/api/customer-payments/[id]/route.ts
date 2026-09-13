import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { CustomerPayment } from '@/lib/models';
import { MANAGER_ROLES } from '@/lib/constants';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { allocateCustomerPayment } from '@/lib/customer-ledger';

async function update(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Payment not found', 404);

    const existing = await CustomerPayment.findById(id).lean<{ customer: unknown; amount: number }>();
    if (!existing) return fail('Payment not found', 404);

    const body = await request.json();
    const update: any = {};
    if (body.amount !== undefined) {
      const amount = Number(body.amount);
      if (!Number.isFinite(amount) || amount <= 0) return fail('Enter an amount greater than 0', 400);
      update.amount = amount;
    }
    for (const f of ['method', 'reference', 'notes', 'monthKey', 'status'] as const) {
      if (body[f] !== undefined) update[f] = body[f];
    }
    if (body.paidAt) update.paidAt = new Date(body.paidAt);

    // A changed amount has to be re-spread over the months it settles, or the
    // split would still describe the old figure. The ledger is read without
    // this payment so its own money is not counted as already settled.
    if (update.amount !== undefined || body.applyTo) {
      update.allocations = await allocateCustomerPayment(
        existing.customer as string,
        update.amount ?? existing.amount,
        body.applyTo || 'oldest',
        id
      );
    }

    const doc = await CustomerPayment.findByIdAndUpdate(id, update, { new: true, runValidators: true });
    return doc ? ok(doc, 'Payment updated') : fail('Payment not found', 404);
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
    if (!mongoose.isValidObjectId(id)) return fail('Payment not found', 404);
    const doc = await CustomerPayment.findByIdAndDelete(id);
    return doc ? ok({ _id: id }, 'Payment deleted') : fail('Payment not found', 404);
  } catch (error: any) {
    return fail(error.message);
  }
}
