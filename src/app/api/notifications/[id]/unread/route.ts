import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Notification } from '@/lib/models';
import { ADMIN_ROLES } from '@/lib/constants';
import { ok, fail, requireUser } from '@/lib/api-crud';

async function mark(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { user, res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Not found', 404);

    // Staff can clear any notification; everyone else only their own.
    const filter: any = { _id: id };
    if (!ADMIN_ROLES.includes(user!.role as never)) filter.recipient = user!.id;

    const doc = await Notification.findOneAndUpdate(filter, { isRead: false }, { new: true });
    return doc ? ok(doc, 'Updated') : fail('Not found', 404);
  } catch (error: any) {
    return fail(error.message);
  }
}

export const PATCH = mark;
export const PUT = mark;
export const POST = mark;
