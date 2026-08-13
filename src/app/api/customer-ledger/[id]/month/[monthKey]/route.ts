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
    const paymentFilter = {
      customer: id,
      archivedAt: null,
      $or: [{ monthKey }, { monthKey: null, paidAt: { $gte: range.start, $lt: range.end } }],
    };

    let entries: number;
    let payments: number;

    if (purge) {
      entries = (await CustomerDelivery.deleteMany({ customer: id, monthKey })).deletedCount ?? 0;
      payments = (await CustomerPayment.deleteMany(paymentFilter)).deletedCount ?? 0;
    } else {
      const now = new Date();
      entries =
        (await CustomerDelivery.updateMany({ customer: id, monthKey, archivedAt: null }, { archivedAt: now }))
          .modifiedCount ?? 0;
      payments = (await CustomerPayment.updateMany(paymentFilter, { archivedAt: now })).modifiedCount ?? 0;
    }

    return ok(
      { monthKey, entries, payments, purged: purge, billed: month.billed, paid: month.paid },
      `${month.label} cleared — ${entries} entries and ${payments} payments ${purge ? 'deleted' : 'archived'}`
    );
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
