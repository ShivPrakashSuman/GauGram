import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Farmer, MilkCollection, MonthlyPaymentLedger } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { MANAGER_ROLES } from '@/lib/constants';

// Settles one farmer's whole month: flags the collections, clears that amount
// from the farmer's running balance, and records the settlement in the ledger.
export async function POST(request: Request) {
  try {
    const { user, res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { farmerId, monthKey } = await request.json();
    if (!farmerId || !mongoose.isValidObjectId(farmerId)) return fail('Select a farmer', 400);
    if (!/^\d{4}-\d{2}$/.test(monthKey || '')) return fail('monthKey must look like 2026-07', 400);

    const [year, month] = monthKey.split('-').map(Number);
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 1);

    const match = {
      farmer: new mongoose.Types.ObjectId(farmerId),
      collectionDate: { $gte: start, $lt: end },
      isPaid: { $ne: true },
    };

    const pending = await MilkCollection.aggregate([
      { $match: match },
      { $group: { _id: null, total: { $sum: '$totalAmount' }, count: { $sum: 1 } } },
    ]);
    const amount = pending[0]?.total ?? 0;
    const count = pending[0]?.count ?? 0;

    if (!count) return fail('Nothing is pending for that month', 400);

    await MilkCollection.updateMany(match, { $set: { isPaid: true, paidAt: new Date() } });
    await Farmer.updateOne({ _id: farmerId }, { $inc: { balance: -amount, totalPaid: amount } });

    await MonthlyPaymentLedger.findOneAndUpdate(
      { entityType: 'farmer', entityId: farmerId, monthKey },
      {
        $set: { totalAmount: amount, paidAmount: amount, status: 'paid', paidAt: new Date(), createdBy: user!.id },
      },
      { upsert: true, new: true }
    );

    return ok({ farmerId, monthKey, amount, entries: count }, `Marked ${count} entries paid`);
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
