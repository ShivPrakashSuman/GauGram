import { connectDB } from '@/lib/db';
import { User } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';

export async function GET(request: Request) {
  try {
    const { user, res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const doc = await User.findById(user!.id).lean();
    return doc ? ok({ user: doc }, 'Fetched') : fail('Account not found', 404);
  } catch (error: any) {
    return fail(error.message);
  }
}

async function save(request: Request) {
  try {
    const { user, res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const body = await request.json();
    // Only self-service fields — role and password are never editable here.
    const update: Record<string, unknown> = {};
    for (const field of ['name', 'email', 'phone', 'avatar', 'address']) {
      if (body[field] !== undefined) update[field] = body[field];
    }

    const doc = await User.findByIdAndUpdate(user!.id, update, { new: true, runValidators: true }).lean();
    return doc ? ok({ user: doc }, 'Profile updated') : fail('Account not found', 404);
  } catch (error: any) {
    if (error?.code === 11000) return fail('That email or phone is already in use', 409);
    return fail(error.message, 400);
  }
}

export const PUT = save;
export const PATCH = save;
