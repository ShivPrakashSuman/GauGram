import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Customer } from '@/lib/models';
import { MANAGER_ROLES } from '@/lib/constants';
import { ok, fail, requireUser, getOneHandler, deleteHandler } from '@/lib/api-crud';

export const GET = getOneHandler(Customer, {}, MANAGER_ROLES);
/**
 * Linking a profile to a login account has to stay one-to-one. A customer who
 * signs up gets a profile automatically; if an admin then points a second,
 * hand-made profile at the same account, `/api/customer-ledger/me` picks
 * whichever it finds first and the khata appears empty to the customer.
 */
async function update(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Customer not found', 404);

    const body = await request.json();
    delete body._id;
    delete body.createdBy;

    const linkTo = body.user ?? body.userId;
    if (linkTo && mongoose.isValidObjectId(linkTo)) {
      const clash = await Customer.findOne({
        _id: { $ne: id },
        $or: [{ user: linkTo }, { userId: linkTo }],
      })
        .select('name')
        .lean();
      if (clash) {
        return fail(
          `That login is already linked to "${(clash as any).name}". Unlink it there first.`,
          409
        );
      }
      // Keep both fields in step — the schema carries a redundant pair.
      body.user = linkTo;
      body.userId = linkTo;
    }

    const doc = await Customer.findByIdAndUpdate(id, body, { new: true, runValidators: true });
    return doc ? ok(doc, 'Customer updated') : fail('Customer not found', 404);
  } catch (error: any) {
    if (error?.code === 11000) return fail('That phone or email is already in use', 409);
    return fail(error.message, 400);
  }
}

export const PUT = update;
export const PATCH = update;
// Customers have no isDeleted flag — deactivate instead of destroying order history.
export const DELETE = deleteHandler(Customer, 'status', MANAGER_ROLES);
