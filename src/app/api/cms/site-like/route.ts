import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { SiteStat } from '@/lib/models';

export async function POST() {
  try {
    await connectDB();
    const stat = await SiteStat.findOneAndUpdate(
      { key: 'global' },
      { $inc: { likes: 1 } },
      { new: true, upsert: true }
    ).lean();
    const { views = 0, likes = 0 } = (stat as { views?: number; likes?: number } | null) ?? {};
    return NextResponse.json({ status: true, message: 'Like recorded', data: { views, likes } });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}
