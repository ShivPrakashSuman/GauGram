import { connectDB } from '@/lib/db';
import { Customer, Employee, Farmer } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { realEmail } from '@/lib/create-login';
import { ADMIN_ROLES, MANAGER_ROLES } from '@/lib/constants';

/**
 * Everything a client needs on startup, in one call: who is signed in, which
 * app section to open, and the profile row behind their role.
 *
 * A mobile app would otherwise have to guess the role, then probe
 * /farmers/me and /employees/me to find out which one exists.
 */
export async function GET(request: Request) {
  try {
    const { user, res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const role = user!.role ?? 'customer';
    let profile: unknown = null;
    let section: 'customer' | 'farmer' | 'staff' = 'customer';

    if (role === 'farmer') {
      section = 'farmer';
      profile = await Farmer.findOne({ user: user!.id, isDeleted: { $ne: true } }).lean();
    } else if (ADMIN_ROLES.includes(role as never)) {
      section = 'staff';
      profile = await Employee.findOne({ user: user!.id })
        .populate('user', 'name email phone avatar')
        .lean();
    } else {
      profile = await Customer.findOne({ $or: [{ user: user!.id }, { userId: user!.id }] }).lean();
    }

    return ok(
      {
        // A phone-registered account has no real address, only the handle
        // sign-in is keyed on; clients show "no email" rather than that.
        user: { id: user!.id, name: user!.name, email: realEmail(user!.email), role },
        section,
        profile,
        // Stated explicitly so a client never has to hardcode the role rules.
        permissions: {
          canOrder: true,
          canUseDashboard: ADMIN_ROLES.includes(role as never) || role === 'farmer',
          canUsePos: ADMIN_ROLES.includes(role as never),
          canManageBusiness: MANAGER_ROLES.includes(role as never),
          canSeeOwnMilkLedger: role === 'farmer',
        },
      },
      'Fetched'
    );
  } catch (error: any) {
    return fail(error.message);
  }
}
