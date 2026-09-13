import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { createLoginUser } from '@/lib/create-login';
import { fail, requireUser } from '@/lib/api-crud';
import { MANAGER_ROLES, ROLES } from '@/lib/constants';

const VALID_ROLES: string[] = Object.values(ROLES);

/**
 * Admin-only account creation. Nothing in the app calls this — the storefront
 * signs up through better-auth's `/api/auth/sign-up/email` — but it is a live
 * public route, and it had two faults worth closing rather than leaving armed:
 *
 *  - `role` came straight off the request body, so an unauthenticated
 *    `{"role":"super_admin"}` minted an owner account.
 *  - It wrote only a `users` row. Credentials live in the separate better-auth
 *    `account` document (see `createLoginUser`), so every account it created
 *    existed but could never sign in.
 */
export async function POST(request: Request) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { name, email, phone, password, role } = await request.json();

    if (!name) return fail('Name is required', 400);
    if (!email && !phone) return fail('An email or phone number is required', 400);
    if (typeof password !== 'string' || password.length < 8) {
      return fail('Password must be at least 8 characters', 400);
    }
    if (role !== undefined && !VALID_ROLES.includes(role)) {
      return fail(`Unknown role "${role}"`, 400);
    }

    // Throws a readable message on a duplicate email or phone.
    const user = await createLoginUser({
      name,
      email,
      phone,
      password,
      role: role || ROLES.CUSTOMER,
    });

    return NextResponse.json(
      { status: true, message: 'User registered', data: { id: user._id } },
      { status: 201 }
    );
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
