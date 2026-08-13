import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Employee } from '@/lib/models';

export async function GET() {
  try {
    await connectDB();
    const team = await Employee.find({ isTeamMember: true, status: { $ne: 'inactive' } })
      .populate('user', 'name image')
      .sort({ teamSortOrder: 1, createdAt: 1 })
      .lean();

    const data = team.map((m: any) => ({
      _id: String(m._id),
      designation: m.designation,
      avatar: m.avatar,
      user: m.user ? { name: m.user.name, avatar: m.user.image } : undefined,
      socialLinks: m.socialLinks,
    }));

    return NextResponse.json({ status: true, message: 'Team fetched', data });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}
