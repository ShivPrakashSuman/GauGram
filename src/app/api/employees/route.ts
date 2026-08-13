import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Employee } from '@/lib/models';
import { listHandler, requireUser, fail } from '@/lib/api-crud';
import { createLoginUser } from '@/lib/create-login';
import { MANAGER_ROLES } from '@/lib/constants';

export const GET = listHandler(Employee, {
  searchFields: ['designation', 'employeeCode'],
  filterFields: ['status', 'department', 'isTeamMember'],
  populate: [{ path: 'user', select: 'name email phone avatar' }],
}, MANAGER_ROLES);

export async function POST(request: Request) {
  try {
    const { user, res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { name, email, phone, password, ...profile } = await request.json();
    if (!name || !phone || !password) {
      return fail('Name, phone, and password are required', 400);
    }

    // An employee is a login account plus a profile row; creating the profile
    // alone would leave someone who shows on the team page but cannot sign in.
    const account = await createLoginUser({ name, email, phone, password, role: 'employee' });
    const employee = await Employee.create({ ...profile, user: account._id, createdBy: user!.id });

    return NextResponse.json({ status: true, message: 'Employee created', data: employee }, { status: 201 });
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
