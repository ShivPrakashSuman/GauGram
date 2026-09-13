import { connectDB } from '@/lib/db';
import { Farmer } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { farmerLedger } from '@/lib/milk-ledger';

// A farmer's own ledger — resolved from the session, never from a query param.
export async function GET(request: Request) {
  try {
    const { user, res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const farmer = await Farmer.findOne({ user: user!.id, isDeleted: { $ne: true } }).lean();
    if (!farmer) return fail('No farmer profile is linked to this account', 404);

    const ledger = await farmerLedger((farmer as any)._id);
    return ok(
      {
        farmer: {
          name: (farmer as any).name,
          farmerCode: (farmer as any).farmerCode,
          balance: ledger.summary.pendingAmount,
        },
        ...ledger,
      },
      'Fetched'
    );
  } catch (error: any) {
    return fail(error.message);
  }
}
