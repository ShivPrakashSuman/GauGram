import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Notification } from '@/lib/models';
import { ADMIN_ROLES } from '@/lib/constants';
import { ok, fail, requireUser } from '@/lib/api-crud';

export async function GET(request: Request) {
  try {
    const { user, res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const { searchParams } = new URL(request.url);
    const limit = Math.min(100, Number(searchParams.get('limit')) || 50);
    const isStaff = ADMIN_ROLES.includes(user!.role as never);

    const filter: any = {};
    // ?all=true is an admin view of everyone's notifications; anyone else only
    // ever sees their own, whatever they ask for.
    if (!(isStaff && searchParams.get('all') === 'true')) filter.recipient = user!.id;
    if (searchParams.get('unread') === 'true') filter.isRead = { $ne: true };

    const rows = await Notification.find(filter)
      .populate('recipient', 'name email')
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return ok(rows, 'Fetched');
  } catch (error: any) {
    return fail(error.message);
  }
}

export async function POST(request: Request) {
  try {
    const { res } = await requireUser(request);
    if (res) return res;
    await connectDB();

    const body = await request.json();
    if (!body.title) return fail('Title is required', 400);

    const notification = await Notification.create({
      type: body.type || 'system',
      title: body.title,
      message: body.message,
      priority: body.priority || 'medium',
      recipient: body.recipient || undefined,
      data: body.data,
    });

    return NextResponse.json({ status: true, message: 'Notification sent', data: notification }, { status: 201 });
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
