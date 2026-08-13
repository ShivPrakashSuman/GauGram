import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Testimonial } from '@/lib/models';
import { readCmsSection } from '@/lib/cms-section';
import { requireUser } from '@/lib/api-crud';
import { MANAGER_ROLES } from '@/lib/constants';

// A static `testimonials/` folder shadows the sibling `[section]` route, so the
// CMS section of the same name needs its own handler to stay reachable.
export async function GET() {
  try {
    return NextResponse.json({
      status: true,
      message: 'CMS section fetched',
      data: await readCmsSection('testimonials'),
    });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}

// The dashboard creates testimonial records on this same path.
export async function POST(request: Request) {
  try {
    const { user, res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const body = await request.json();
    if (!body.name || !body.content) {
      return NextResponse.json({ status: false, message: 'Name and content are required' }, { status: 400 });
    }

    const doc = await Testimonial.create({ ...body, createdBy: user!.id });
    return NextResponse.json({ status: true, message: 'Testimonial created', data: doc }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 400 });
  }
}
