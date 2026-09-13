import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Notification } from '@/lib/models';
import { ADMIN_ROLES } from '@/lib/constants';
import { ok, fail, requireUser } from '@/lib/api-crud';

// Replies are appended to the notification's free-form `data.replies` array —
// there is no separate thread collection.
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { user, res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Not found', 404);

    const { message } = await request.json();
    if (!message?.trim()) return fail('Reply cannot be empty', 400);

    // Same rule as marking one read: staff reach any notification, everyone
    // else only their own. Without the filter any signed-in person could post
    // into a stranger's thread by id — and the reply response hands back the
    // whole notification, so it read their data too.
    const filter: Record<string, unknown> = { _id: id };
    if (!ADMIN_ROLES.includes(user!.role as never)) filter.recipient = user!.id;

    const doc = await Notification.findOneAndUpdate(
      filter,
      {
        $push: {
          'data.replies': {
            message: message.trim(),
            userName: user!.name || user!.email,
            userId: user!.id,
            createdAt: new Date(),
          },
        },
      },
      { new: true }
    );

    return doc ? ok(doc, 'Reply sent') : fail('Not found', 404);
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
