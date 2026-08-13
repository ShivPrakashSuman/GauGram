import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Notification } from '@/lib/models';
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

    const doc = await Notification.findByIdAndUpdate(
      id,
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
