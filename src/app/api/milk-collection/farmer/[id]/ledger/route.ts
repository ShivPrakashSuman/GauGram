import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Farmer } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { farmerLedger } from '@/lib/milk-ledger';
import { MANAGER_ROLES } from '@/lib/constants';

export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Farmer not found', 404);

    const farmer = await Farmer.findById(id).lean();
    if (!farmer) return fail('Farmer not found', 404);

    const { collections, summary } = await farmerLedger(id);
    return ok({ farmer: { name: (farmer as any).name, balance: (farmer as any).balance }, collections, summary }, 'Fetched');
  } catch (error: any) {
    return fail(error.message);
  }
}
