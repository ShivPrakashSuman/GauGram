import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Customer, CustomerDelivery, CustomerPayment, MonthlyPaymentLedger } from '@/lib/models';
import { MANAGER_ROLES } from '@/lib/constants';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { customerLedger } from '@/lib/customer-ledger';

function parseMonth(monthKey: string) {
  if (!/^\d{4}-\d{2}$/.test(monthKey)) return null;
  const [y, m] = monthKey.split('-').map(Number);
  return { start: new Date(y, m - 1, 1), end: new Date(y, m, 1) };
}

/**
 * Clears one settled month out of the live khata.
 *
 * Both sides go together — the entries *and* the payments that settled them.
 * Removing only the entries would leave those payments cancelling a debt that no
 * longer exists, and every later month would read as under-billed.
 *
 * Rows are archived rather than destroyed, so a customer asking "what did I pay
 * in July?" can still be answered; `?purge=true` deletes them outright. A
 * summary is written to `monthlypaymentledgers` either way.
 *
 * Refuses while anything is still owed: clearing an unpaid month would erase the
 * evidence of the debt.
 */
export async function DELETE(request: Request, ctx: { params: Promise<{ id: string; monthKey: string }> }) {
  try {
    const { user, res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { id, monthKey } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Customer not found', 404);

    const range = parseMonth(monthKey);
    if (!range) return fail('Month must look like 2026-08', 400);

    const customer = await Customer.findById(id).select('name').lean();
    if (!customer) return fail('Customer not found', 404);

    const { months } = await customerLedger(id);
    const month = months.find((m) => m.monthKey === monthKey);
    if (!month) return fail('Nothing recorded for that month', 404);

    if (month.outstanding > 0) {
      return fail(
        `₹${month.outstanding} is still due for ${month.label} — settle it before clearing`,
        400
      );
    }

    // Keep the money trail before removing the detail behind it.
    await MonthlyPaymentLedger.findOneAndUpdate(
      { entityType: 'customer', entityId: id, monthKey },
      {
        $set: {
          totalAmount: month.billed,
          paidAmount: month.paid,
          status: 'paid',
          paidAt: new Date(),
          notes: `Cleared by admin — ${month.entries} entries archived`,
          createdBy: user!.id,
        },
      },
      { upsert: true, new: true }
    );

    const purge = new URL(request.url).searchParams.get('purge') === 'true';
    const now = new Date();

    /**
     * A payment leaves with the month only if the whole of it settled that
     * month. One that also covers another month keeps its remaining share and
     * loses only the slice belonging here — archiving it whole would carry off
     * money the later months still need, and leaving it whole would let that
     * slice go on cancelling a debt that no longer exists.
     */
    const live = await CustomerPayment.find({ customer: id, archivedAt: null }).lean();
    const wholeIds: mongoose.Types.ObjectId[] = [];
    let splitCount = 0;

    for (const payment of live as any[]) {
      const allocations: { monthKey: string; amount: number }[] = payment.allocations ?? [];
      const belongsWholly = allocations.length
        ? allocations.every((a) => a.monthKey === monthKey)
        : payment.monthKey === monthKey ||
          (!payment.monthKey &&
            payment.paidAt >= range.start &&
            payment.paidAt < range.end);

      if (belongsWholly) {
        wholeIds.push(payment._id);
        continue;
      }

      const share = allocations
        .filter((a) => a.monthKey === monthKey)
        .reduce((s, a) => s + a.amount, 0);
      if (share <= 0) continue;

      splitCount++;
      await CustomerPayment.updateOne(
        { _id: payment._id },
        {
          $set: {
            amount: Math.round((payment.amount - share) * 100) / 100,
            allocations: allocations.filter((a) => a.monthKey !== monthKey),
            notes: `${payment.notes ? `${payment.notes} — ` : ''}₹${share} archived with ${month.label}`,
          },
        }
      );
    }

    let entries: number;
    let payments: number;

    if (purge) {
      entries = (await CustomerDelivery.deleteMany({ customer: id, monthKey })).deletedCount ?? 0;
      payments = (await CustomerPayment.deleteMany({ _id: { $in: wholeIds } })).deletedCount ?? 0;
    } else {
      entries =
        (await CustomerDelivery.updateMany({ customer: id, monthKey, archivedAt: null }, { archivedAt: now }))
          .modifiedCount ?? 0;
      payments =
        (await CustomerPayment.updateMany({ _id: { $in: wholeIds } }, { archivedAt: now }))
          .modifiedCount ?? 0;
    }

    return ok(
      { monthKey, entries, payments, splitPayments: splitCount, purged: purge, billed: month.billed, paid: month.paid },
      `${month.label} cleared — ${entries} entries and ${payments} payments ${purge ? 'deleted' : 'archived'}`
    );
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
