import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Farmer } from '@/lib/models';

// Public endpoint — only the fields the marketing site shows, never phone,
// bank details or payment balances.
export async function GET(request: Request) {
  try {
    await connectDB();
    const limit = Number(new URL(request.url).searchParams.get('limit')) || 8;
    const farmers = await Farmer.find(
      { isDeleted: { $ne: true }, status: 'active' },
      { name: 1, village: 1, avatar: 1, socialLinks: 1 }
    )
      .sort({ createdAt: 1 })
      .limit(limit)
      .lean();

    return NextResponse.json({ status: true, message: 'Farmers fetched', data: farmers });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}
