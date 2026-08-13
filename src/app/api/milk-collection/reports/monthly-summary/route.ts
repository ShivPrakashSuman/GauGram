import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { MilkCollection } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { monthRange, monthKeyOf } from '@/lib/milk-ledger';
import { MANAGER_ROLES } from '@/lib/constants';

// Per-farmer totals for one month, with paid/unpaid split so the page can show
// who still needs settling and enable the "mark month paid" action.
export async function GET(request: Request) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { searchParams } = new URL(request.url);
    const now = new Date();
    const month = Number(searchParams.get('month')) || now.getMonth() + 1;
    const year = Number(searchParams.get('year')) || now.getFullYear();
    const farmer = searchParams.get('farmer');

    const { start, end } = monthRange(month, year);
    const match: any = { collectionDate: { $gte: start, $lt: end } };
    if (farmer && mongoose.isValidObjectId(farmer)) {
      match.farmer = new mongoose.Types.ObjectId(farmer);
    }

    const rows = await MilkCollection.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$farmer',
          totalQuantity: { $sum: '$quantity' },
          totalAmount: { $sum: '$totalAmount' },
          paidAmount: { $sum: { $cond: ['$isPaid', '$totalAmount', 0] } },
          unpaidAmount: { $sum: { $cond: ['$isPaid', 0, '$totalAmount'] } },
          unpaidCount: { $sum: { $cond: ['$isPaid', 0, 1] } },
        },
      },
      { $lookup: { from: 'farmers', localField: '_id', foreignField: '_id', as: 'farmer' } },
      { $unwind: { path: '$farmer', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          farmer: { _id: '$farmer._id', name: '$farmer.name', village: '$farmer.village' },
          totalQuantity: 1,
          totalAmount: 1,
          paidAmount: 1,
          unpaidAmount: 1,
          isMonthPaid: { $eq: ['$unpaidCount', 0] },
        },
      },
      { $sort: { totalAmount: -1 } },
    ]);

    const monthKey = monthKeyOf(month, year);
    return ok(rows.map((r) => ({ ...r, monthKey })), 'Fetched');
  } catch (error: any) {
    return fail(error.message);
  }
}
