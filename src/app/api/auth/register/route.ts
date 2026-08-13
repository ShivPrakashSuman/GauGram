import { NextResponse } from 'next/server';
import {connectDB} from '@/lib/db';
import { User } from '@/lib/models';
import bcrypt from 'bcryptjs';

export async function POST(request: Request) {
  try {
    await connectDB();
    const body = await request.json();
    const { name, email, phone, password, role } = body;

    if (email) {
      const exists = await User.findOne({ email, isDeleted: { $ne: true } });
      if (exists) return NextResponse.json({ status: false, message: 'Email already registered' }, { status: 409 });
    }
    
    if (phone) {
      const phoneExists = await User.findOne({ phone, isDeleted: { $ne: true } });
      if (phoneExists) return NextResponse.json({ status: false, message: 'Phone already registered' }, { status: 409 });
    }

    const hashed = await bcrypt.hash(password, 12);
    const userRole = role || 'customer';

    const user = await User.create({ name, email, phone, password: hashed, role: userRole });
    
    return NextResponse.json({ status: true, message: 'User registered', data: { id: user._id } }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}
