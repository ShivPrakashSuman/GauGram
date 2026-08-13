import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Category } from '@/lib/models';
import { listHandler, requireUser } from '@/lib/api-crud';

// Public: the shop and homepage read categories without a session.
export const GET = listHandler(
  Category,
  {
    searchFields: ['name', 'slug'],
    filterFields: ['isActive', 'productType', 'parent'],
    defaultSort: 'sortOrder',
    maxLimit: 200,
  },
  null
);

export async function POST(request: Request) {
  try {
    const { user, res } = await requireUser(request);
    if (res) return res;
    await connectDB();

    const body = await request.json();
    body.createdBy = user!.id;
    const category = await Category.create(body);

    return NextResponse.json({ status: true, message: 'Category created', data: category }, { status: 201 });
  } catch (error: any) {
    if (error?.code === 11000) {
      return NextResponse.json({ status: false, message: 'That slug is already in use' }, { status: 409 });
    }
    return NextResponse.json({ status: false, message: error.message }, { status: 400 });
  }
}
