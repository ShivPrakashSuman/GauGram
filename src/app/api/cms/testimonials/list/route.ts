import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Testimonial } from '@/lib/models';

export async function GET(request: Request) {
  try {
    await connectDB();
    const limit = Number(new URL(request.url).searchParams.get('limit')) || 20;
    const testimonials = await Testimonial.find({ isActive: { $ne: false } })
      .sort({ sortOrder: 1, createdAt: -1 })
      .limit(limit)
      .lean();
    return NextResponse.json({ status: true, message: 'Testimonials fetched', data: testimonials });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}
