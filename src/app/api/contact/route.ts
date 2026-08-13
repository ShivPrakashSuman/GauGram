import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Notification } from '@/lib/models';
import { fail } from '@/lib/api-crud';

// Public form. With no mail provider configured, the enquiry is stored as a
// high-priority notification so staff still see it in the dashboard.
export async function POST(request: Request) {
  try {
    await connectDB();
    const body = await request.json();

    const name = String(body.name ?? '').trim();
    const message = String(body.message ?? '').trim();
    if (!name || !message) return fail('Name and message are required', 400);

    const notification = await Notification.create({
      type: 'system',
      title: `Contact enquiry from ${name}`,
      message,
      priority: 'high',
      data: {
        name,
        email: body.email?.trim(),
        phone: body.phone?.trim(),
        subject: body.subject?.trim(),
      },
    });

    return NextResponse.json(
      { status: true, message: 'Thanks — we will get back to you shortly', data: { _id: notification._id } },
      { status: 201 }
    );
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
