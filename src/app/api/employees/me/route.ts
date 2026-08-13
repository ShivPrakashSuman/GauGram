import { connectDB } from '@/lib/db';
import { Employee } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';

// Any signed-in user may ask for their own employee profile; the lookup is
// scoped to their session id, so there is nothing to leak.
export async function GET(request: Request) {
  try {
    const { user, res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const employee = await Employee.findOne({ user: user!.id })
      .populate('user', 'name email phone avatar')
      .lean();

    return employee ? ok(employee, 'Fetched') : fail('No employee profile', 404);
  } catch (error: any) {
    return fail(error.message);
  }
}
