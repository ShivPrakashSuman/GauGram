import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { User } from '@/lib/models';
import { buildListQuery, paginationOf, ok, fail, requireUser } from '@/lib/api-crud';
import { createLoginUser } from '@/lib/create-login';
import { MANAGER_ROLES } from '@/lib/constants';

// A franchise is a user account with the franchise role — there is no separate
// collection for it.
const BASE = { role: 'franchise', isDeleted: { $ne: true } };

export async function GET(request: Request) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { page, limit, sort, filter } = buildListQuery(request, {
      searchFields: ['name', 'email', 'phone'],
      baseFilter: BASE,
    });

    const [items, total] = await Promise.all([
      User.find(filter)
        .select('name email phone isActive createdAt')
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    return ok(items, 'Fetched', { pagination: paginationOf(total, page, limit) });
  } catch (error: any) {
    return fail(error.message);
  }
}

export async function POST(request: Request) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { name, email, phone, password } = await request.json();
    if (!name || !phone || !password) return fail('Name, phone, and password are required', 400);

    const franchise = await createLoginUser({ name, email, phone, password, role: 'franchise' });
    return NextResponse.json(
      { status: true, message: 'Franchise created', data: { _id: franchise._id, name, email, phone } },
      { status: 201 }
    );
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
