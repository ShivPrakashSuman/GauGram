import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { FarmerPayment } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { recomputeFarmerTotals } from '@/lib/milk-ledger';
import { MANAGER_ROLES } from '@/lib/constants';

/** Undoes a payment that was entered by mistake, and puts the dues back. */
export async function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Payment not found', 404);

    const payment = await FarmerPayment.findByIdAndDelete(id);
    if (!payment) return fail('Payment not found', 404);

    const summary = await recomputeFarmerTotals(payment.farmer);
    return ok({ _id: id, summary }, 'Payment removed');
  } catch (error: any) {
    return fail(error.message);
  }
}
