import { connectDB } from '@/lib/db';
import { Customer, Farmer, User } from '@/lib/models';
import { ok, fail, requireUser, duplicateFail } from '@/lib/api-crud';
import {
  isPlaceholderEmail,
  isValidEmail,
  normalizeEmail,
  phoneLoginEmail,
  realEmail,
} from '@/lib/create-login';

/**
 * The account someone can edit about themselves.
 *
 * Farmers and employees are registered by an admin who usually has no email for
 * them, so their account is keyed on a phone-derived handle. That handle is not
 * an inbox and is never shown back: it is stripped here, the screen reads
 * "no email", and adding one from My Profile replaces it.
 */
function present(doc: Record<string, unknown>) {
  return { ...doc, email: realEmail(doc.email as string | undefined) };
}

export async function GET(request: Request) {
  try {
    const { user, res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const doc = await User.findById(user!.id).lean();
    return doc ? ok({ user: present(doc) }, 'Fetched') : fail('Account not found', 404);
  } catch (error: any) {
    return fail(error.message);
  }
}

async function save(request: Request) {
  try {
    const { user, res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const body = await request.json();
    // Only self-service fields — role and password are never editable here.
    const update: Record<string, unknown> = {};
    for (const field of ['name', 'phone', 'avatar']) {
      if (body[field] !== undefined) update[field] = body[field];
    }
    // The storefront panel posts `address` as a plain string; the schema keeps
    // an object there, and casting "" would reject the whole save.
    if (body.address && typeof body.address === 'object') update.address = body.address;

    const current = await User.findById(user!.id).select('email phone').lean<{
      email?: string;
      phone?: string;
    }>();
    if (!current) return fail('Account not found', 404);

    const phone = (update.phone as string | undefined)?.trim() ?? current.phone;
    if (update.phone !== undefined) update.phone = phone || undefined;

    if (body.email !== undefined) {
      const email = normalizeEmail(body.email);
      if (email && (!isValidEmail(email) || isPlaceholderEmail(email))) {
        return fail(`"${body.email}" is not a valid email address`, 400);
      }
      if (email) {
        update.email = email;
      } else if (phone) {
        // Sign-in resolves an account by email, so it can never be left without
        // one: removing the address falls back to the phone-derived handle the
        // account was created with, and signing in by phone keeps working.
        update.email = phoneLoginEmail(phone);
      } else {
        return fail('Add a phone number before removing your email address', 400);
      }
    } else if (update.phone && isPlaceholderEmail(current.email)) {
      // No real address on file: keep the handle pointing at the new number.
      update.email = phoneLoginEmail(phone!);
    }

    const doc = await User.findByIdAndUpdate(user!.id, update, {
      new: true,
      runValidators: true,
    }).lean<Record<string, unknown>>();
    if (!doc) return fail('Account not found', 404);

    await syncProfileRow(user!.id, doc);
    return ok({ user: present(doc) }, 'Profile updated');
  } catch (error: any) {
    if (error?.code === 11000) return duplicateFail(error);
    return fail(error.message, 400);
  }
}

/**
 * The dashboard lists contact details off the Farmer/Customer row rather than
 * the account, so a self-service change has to land there too — otherwise the
 * admin's screen keeps showing the old details for good. (Employees keep no
 * copy of their own: their screens read straight through to the account.)
 */
async function syncProfileRow(userId: string, doc: Record<string, unknown>) {
  const email = realEmail(doc.email as string | undefined);
  const contact = {
    $set: {
      name: doc.name as string,
      phone: (doc.phone as string) ?? '',
      ...(email ? { email } : {}),
    },
    // A blank string is not an address; drop the field instead of storing one.
    ...(email ? {} : { $unset: { email: '' } }),
  };
  try {
    await Promise.all([
      Farmer.updateOne({ user: userId }, contact),
      Customer.updateOne({ $or: [{ user: userId }, { userId }] }, contact),
    ]);
  } catch (error) {
    // The account is already saved and is what sign-in uses; a stale profile row
    // must not turn a successful update into an error the person cannot act on.
    console.error('Could not mirror profile contact details', error);
  }
}

export const PUT = save;
export const PATCH = save;
