import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { User } from '@/lib/models';
import { sendEmail } from '@/lib/notify-channels';
import { isPlaceholderEmail } from '@/lib/create-login';
import crypto from 'crypto';

// One reply for every outcome. The two branches used to return different
// messages — "If an account exists, a link was sent" versus "Reset link
// generated" — which told an attacker exactly which addresses are registered,
// the opposite of what the code claimed to do.
const SAME_ANSWER = {
  status: true,
  message: 'If an account exists, a reset link has been sent',
  data: { sent: true },
};

export async function POST(request: Request) {
  try {
    await connectDB();
    const { loginId } = await request.json();
    const identifier = String(loginId ?? '').trim();
    if (!identifier) return NextResponse.json(SAME_ANSWER);

    const digits = identifier.replace(/\D/g, '');
    const user = await User.findOne({
      $or: [
        { email: identifier.toLowerCase() },
        { phone: { $in: [identifier, digits] } },
      ],
      isDeleted: { $ne: true },
    });

    if (!user) return NextResponse.json(SAME_ANSWER);

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.resetPasswordExpire = Date.now() + 15 * 60 * 1000;
    await user.save();

    const base = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const resetLink = `${base}/reset-password/${resetToken}`;

    // Farmers and employees are registered by an admin with a phone-derived
    // login handle, which is not a real inbox — mailing it would bounce, and it
    // must never be treated as a delivery address.
    const inbox = isPlaceholderEmail(user.email) ? null : user.email;

    if (inbox) {
      // The link used to be returned in the response outside production and
      // never emailed at all, so reset was non-functional for real users and a
      // takeover oracle on any non-production build. It only goes to the inbox.
      const result = await sendEmail(
        inbox,
        'Reset your password',
        `A password reset was requested for your account.\n\n` +
          `Open this link within 15 minutes to choose a new password:\n${resetLink}\n\n` +
          `If you did not ask for this, ignore this message — nothing has changed.`
      );
      if (!result.sent) {
        // Logged, not surfaced: the reply must not differ by outcome.
        console.error('Password reset email failed:', result.error);
      }
    } else {
      console.error(
        'Password reset requested for an account with no email on file:',
        String(user._id)
      );
    }

    return NextResponse.json(SAME_ANSWER);
  } catch (error: any) {
    console.error('forgot-password failed:', error?.message);
    // Even a failure must not distinguish a known account from an unknown one.
    return NextResponse.json(SAME_ANSWER);
  }
}
