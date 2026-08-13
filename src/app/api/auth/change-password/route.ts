import bcrypt from 'bcryptjs';
import { connectDB } from '@/lib/db';
import { User } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { setLoginPassword } from '@/lib/create-login';

export async function POST(request: Request) {
  try {
    const { user, res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const { currentPassword, newPassword } = await request.json();
    if (!newPassword || newPassword.length < 8) return fail('New password must be at least 8 characters', 400);

    // `password` is select:false on the schema, so ask for it explicitly.
    const doc = await User.findById(user!.id).select('+password');
    if (!doc) return fail('Account not found', 404);

    const matches = doc.password ? await bcrypt.compare(currentPassword || '', doc.password) : false;
    if (!matches) return fail('Current password is incorrect', 400);

    await setLoginPassword(doc._id, newPassword);
    return ok({ changed: true }, 'Password changed');
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
