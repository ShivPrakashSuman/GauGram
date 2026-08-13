import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { User } from '@/lib/models';
import { fail } from '@/lib/api-crud';
import { setLoginPassword } from '@/lib/create-login';

export async function POST(request: Request, ctx: { params: Promise<{ token: string }> }) {
  try {
    await connectDB();
    const { token } = await ctx.params;
    const { password, confirmPassword } = await request.json();

    if (!password || password.length < 8) return fail('Password must be at least 8 characters', 400);
    if (confirmPassword !== undefined && password !== confirmPassword) {
      return fail('Passwords do not match', 400);
    }

    // forgot-password stores the SHA-256 of the emailed token, never the token.
    const hashed = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashed,
      resetPasswordExpire: { $gt: Date.now() },
    });
    if (!user) return fail('Reset link is invalid or has expired', 400);

    // Updates both the user row and the credential record better-auth reads.
    await setLoginPassword(user._id, password);

    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    return NextResponse.json({ status: true, message: 'Password reset', data: { reset: true } });
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
