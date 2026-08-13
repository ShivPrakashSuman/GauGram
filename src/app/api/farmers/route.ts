import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Farmer } from '@/lib/models';
import { listHandler, requireUser, fail } from '@/lib/api-crud';
import { createLoginUser } from '@/lib/create-login';
import { MANAGER_ROLES } from '@/lib/constants';

export const GET = listHandler(Farmer, {
  searchFields: ['name', 'phone', 'village', 'farmerCode'],
  filterFields: ['status'],
  baseFilter: { isDeleted: { $ne: true } },
}, MANAGER_ROLES);

export async function POST(request: Request) {
  try {
    const { user, res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { password, ...profile } = await request.json();
    if (!profile.name || !profile.phone) return fail('Name and phone are required', 400);

    // The farmer form offers an optional login password. Without this the field
    // was silently dropped and the farmer could never open their own payments
    // page — the profile existed but no account backed it.
    let account = null;
    if (password) {
      account = await createLoginUser({
        name: profile.name,
        phone: profile.phone,
        email: profile.email,
        password,
        role: 'farmer',
      });
    }

    const farmer = await Farmer.create({
      ...profile,
      ...(account ? { user: account._id } : {}),
      createdBy: user!.id,
    });

    return NextResponse.json(
      {
        status: true,
        message: account ? 'Farmer created with login access' : 'Farmer created',
        data: farmer,
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error?.code === 11000) {
      const field = Object.keys(error.keyPattern ?? {})[0] ?? 'value';
      return fail(`That ${field} is already in use`, 409);
    }
    return fail(error.message, 400);
  }
}
