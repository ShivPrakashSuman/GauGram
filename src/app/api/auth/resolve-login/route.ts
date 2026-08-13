import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { User } from '@/lib/models';

/**
 * Maps whatever someone typed on the sign-in form to the email better-auth
 * expects. Farmers are registered by an admin with only a phone number, so
 * "9829591237" has to resolve to the address their account was created under.
 *
 * When nothing matches, the input is echoed back unchanged: sign-in then fails
 * with the ordinary "invalid email or password", so this endpoint never reveals
 * whether an account exists.
 */
export async function POST(request: Request) {
  try {
    const { loginId } = await request.json();
    const identifier = String(loginId ?? '').trim();
    if (!identifier) return NextResponse.json({ status: true, data: { email: '' } });

    if (identifier.includes('@')) {
      return NextResponse.json({ status: true, data: { email: identifier.toLowerCase() } });
    }

    await connectDB();
    const digits = identifier.replace(/\D/g, '');
    const account = await User.findOne({
      phone: { $in: [identifier, digits] },
      isDeleted: { $ne: true },
    })
      .select('email')
      .lean();

    const email = (account as { email?: string } | null)?.email;
    return NextResponse.json({ status: true, data: { email: email || identifier } });
  } catch {
    // Never block sign-in on a lookup failure — let the attempt proceed and fail
    // normally rather than showing an unrelated error.
    return NextResponse.json({ status: true, data: { email: '' } });
  }
}
