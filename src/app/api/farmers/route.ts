import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Farmer } from '@/lib/models';
import { listHandler, requireUser, fail, duplicateFail } from '@/lib/api-crud';
import { createLoginUser, deleteLoginUser, isValidEmail, normalizeEmail } from '@/lib/create-login';
import { nextCode } from '@/lib/generate-code';
import { farmerBalances } from '@/lib/milk-ledger';
import { MANAGER_ROLES } from '@/lib/constants';

const listFarmers = listHandler(Farmer, {
  searchFields: ['name', 'phone', 'village', 'farmerCode'],
  filterFields: ['status'],
  baseFilter: { isDeleted: { $ne: true } },
}, MANAGER_ROLES);

/**
 * The farmer list, with each row's dues split into this month and everything
 * carried over from before. The list screen shows both columns, so computing
 * them per page here saves it a request per farmer.
 */
export async function GET(request: Request) {
  const res = await listFarmers(request);
  if (!res.ok) return res;

  const payload = await res.json();
  const rows = (payload.data ?? []) as { _id: string }[];
  if (!rows.length) return NextResponse.json(payload);

  const balances = await farmerBalances(rows.map((r) => r._id));
  return NextResponse.json({
    ...payload,
    data: rows.map((row) => ({ ...row, ...balances.get(String(row._id)) })),
  });
}

export async function POST(request: Request) {
  try {
    const { user, res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { password, ...profile } = await request.json();
    if (!profile.name || !profile.phone) return fail('Name and phone are required', 400);

    // Email is optional here — most farmers do not have one when the admin
    // registers them, and they can add their own later from My Profile. An
    // empty string must not be stored as if it were an address.
    const email = normalizeEmail(profile.email);
    if (email && !isValidEmail(email)) return fail(`"${profile.email}" is not a valid email address`, 400);
    profile.email = email;

    // The farmer form offers an optional login password. Without this the field
    // was silently dropped and the farmer could never open their own payments
    // page — the profile existed but no account backed it.
    let account = null;
    if (password) {
      account = await createLoginUser({
        name: profile.name,
        phone: profile.phone,
        email,
        password,
        role: 'farmer',
      });
    }

    let farmer;
    try {
      farmer = await Farmer.create({
        ...profile,
        // Never left blank: the live unique index on this field indexes a
        // missing value as null, so the second code-less farmer would be
        // rejected as a duplicate. See src/lib/generate-code.ts.
        farmerCode: profile.farmerCode?.trim() || (await nextCode(Farmer, 'farmerCode', 'FR')),
        ...(account ? { user: account._id } : {}),
        createdBy: user!.id,
      });
    } catch (error) {
      // Roll the account back rather than stranding a login with no profile.
      if (account) await deleteLoginUser(account._id);
      throw error;
    }

    return NextResponse.json(
      {
        status: true,
        message: account ? 'Farmer created with login access' : 'Farmer created',
        data: farmer,
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error?.code === 11000) return duplicateFail(error);
    return fail(error.message, 400);
  }
}
