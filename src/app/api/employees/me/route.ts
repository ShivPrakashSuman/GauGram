import { connectDB } from '@/lib/db';
import { Employee } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { realEmail } from '@/lib/create-login';

// Any signed-in user may ask for their own employee profile; the lookup is
// scoped to their session id, so there is nothing to leak.
export async function GET(request: Request) {
  try {
    const { user, res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const employee = await Employee.findOne({ user: user!.id })
      .populate('user', 'name email phone avatar')
      .lean<{ user?: { email?: string } }>();

    if (!employee) return fail('No employee profile', 404);
    // The phone-derived sign-in handle is not an inbox — an account without a
    // real address should read as blank, not as an invented one.
    if (employee.user) employee.user.email = realEmail(employee.user.email);
    return ok(employee, 'Fetched');
  } catch (error: any) {
    return fail(error.message);
  }
}
