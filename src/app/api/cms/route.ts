import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { CmsSetting } from '@/lib/models';

export async function GET() {
  try {
    await connectDB();
    const sections = await CmsSetting.find({ isActive: { $ne: false } }).lean();
    return NextResponse.json({ status: true, message: 'CMS fetched', data: sections });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}
