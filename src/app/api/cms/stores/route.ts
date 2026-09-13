import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { StoreLocation } from '@/lib/models';
import { fail, requireUser } from '@/lib/api-crud';
import { toStoreDoc, validateStoreCoords } from '@/lib/store-doc';
import { MANAGER_ROLES } from '@/lib/constants';

export async function POST(request: Request) {
  try {
    const { user, res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const body = toStoreDoc(await request.json());
    if (!body.name) return fail('Name is required', 400);
    const coordError = validateStoreCoords(body, { required: true });
    if (coordError) return fail(coordError, 400);

    const store = await StoreLocation.create({ ...body, createdBy: user!.id });
    return NextResponse.json({ status: true, message: 'Location created', data: store }, { status: 201 });
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
