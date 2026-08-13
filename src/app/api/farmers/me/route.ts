import { connectDB } from '@/lib/db';
import { Farmer } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';

export async function GET(request: Request) {
  try {
    const { user, res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const farmer = await Farmer.findOne({ user: user!.id, isDeleted: { $ne: true } }).lean();
    return farmer ? ok(farmer, 'Fetched') : fail('No farmer profile', 404);
  } catch (error: any) {
    return fail(error.message);
  }
}
