import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { SiteStat } from '@/lib/models';

export async function GET() {
  try {
    await connectDB();
    const stat = await SiteStat.findOne({ key: 'global' }).lean();
    const { views = 0, likes = 0 } = (stat as { views?: number; likes?: number } | null) ?? {};
    return NextResponse.json({ status: true, message: 'Site stats fetched', data: { views, likes } });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}
