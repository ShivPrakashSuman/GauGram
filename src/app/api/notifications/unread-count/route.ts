import { connectDB } from '@/lib/db';
import { Notification } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';

export async function GET(request: Request) {
  try {
    const { user, res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const count = await Notification.countDocuments({ recipient: user!.id, isRead: { $ne: true } });
    return ok({ count }, 'Fetched');
  } catch (error: any) {
    return fail(error.message);
  }
}
