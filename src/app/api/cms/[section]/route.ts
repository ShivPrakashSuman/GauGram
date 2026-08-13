import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { CmsSetting } from '@/lib/models';
import { readCmsSection } from '@/lib/cms-section';
import { requireUser } from '@/lib/api-crud';
import { MANAGER_ROLES } from '@/lib/constants';

// Sections the site asks for but that were never seeded (legal pages etc.) come
// back as {} so the caller renders its hardcoded fallback instead of erroring.
export async function GET(request: Request, { params }: { params: Promise<{ section: string }> }) {
  try {
    const { section } = await params;
    return NextResponse.json({
      status: true,
      message: 'CMS section fetched',
      data: await readCmsSection(section),
    });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}

async function save(request: Request, ctx: { params: Promise<{ section: string }> }) {
  try {
    const { user, res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { section } = await ctx.params;
    const body = await request.json();

    const doc = await CmsSetting.findOneAndUpdate(
      { section },
      { $set: { data: body, isActive: true, updatedBy: user!.id } },
      { upsert: true, new: true, runValidators: true }
    );

    return NextResponse.json({ status: true, message: 'Saved', data: doc.data });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 400 });
  }
}

export const PUT = save;
export const POST = save;
export const PATCH = save;
