import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { FarmerPayment } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { farmerLedger, recomputeFarmerTotals } from '@/lib/milk-ledger';
import { MANAGER_ROLES } from '@/lib/constants';

/**
 * Settles whatever is still open for one farmer's month in a single step.
 *
 * It records a real payment for the outstanding amount rather than only
 * flipping flags, so the month shows *how* it was cleared and the farmer's
 * balance keeps matching the payment history. Part payments made earlier in the
 * month are already counted, so only the remainder is written.
 */
export async function POST(request: Request) {
  try {
    const { user, res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { farmerId, monthKey, method } = await request.json();
    if (!farmerId || !mongoose.isValidObjectId(farmerId)) return fail('Select a farmer', 400);
    if (!/^\d{4}-\d{2}$/.test(monthKey || '')) return fail('monthKey must look like 2026-07', 400);

    const { months } = await farmerLedger(farmerId);
    const month = months.find((m) => m.monthKey === monthKey);
    if (!month || month.due <= 0) return fail('Nothing is pending for that month', 400);

    const payment = await FarmerPayment.create({
      farmer: farmerId,
      amount: month.due,
      paidAt: new Date(),
      method: method || 'cash',
      notes: `Settled ${month.label}`,
      allocations: [{ monthKey, amount: month.due }],
      createdBy: user!.id,
    });

    const summary = await recomputeFarmerTotals(farmerId);

    return ok(
      { farmerId, monthKey, amount: month.due, entries: month.entries, payment, summary },
      `${month.label} settled — ${month.due.toFixed(2)} paid`
    );
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
