import { NextResponse } from 'next/server';
import {connectDB} from '@/lib/db';
import { User } from '@/lib/models';
import crypto from 'crypto';

export async function POST(request: Request) {
  try {
    await connectDB();
    const body = await request.json();
    const { loginId } = body;

    const user = await User.findOne({ $or: [{ email: loginId }, { phone: loginId }] });
    
    // Always return success to prevent email enumeration
    if (!user) return NextResponse.json({ status: true, message: 'If an account exists, a link was sent', data: { sent: true } });

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.resetPasswordExpire = Date.now() + 15 * 60 * 1000;
    await user.save();

    const frontendUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const resetLink = `${frontendUrl}/reset-password/${resetToken}`;
    
    // TODO: Send email here (using the existing email service logic if needed)

    const isProd = process.env.NODE_ENV === 'production';
    return NextResponse.json({ 
      status: true, 
      message: 'Reset link generated', 
      data: isProd ? { sent: true } : { sent: true, resetLink } 
    });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}
