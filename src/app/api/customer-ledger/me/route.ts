import { connectDB } from '@/lib/db';
import { Customer, CustomerDelivery, CustomerPayment } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { customerLedger } from '@/lib/customer-ledger';

/**
 * The signed-in customer's own khata. The profile is resolved from the session,
 * never from a query parameter, so nobody can read someone else's account by
 * changing an id.
 */
export async function GET(request: Request) {
  try {
    const { user, res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const customer = await Customer.findOne({
      $or: [{ user: user!.id }, { userId: user!.id }],
    })
      .select('name phone email address city')
      .lean();

    if (!customer) return fail('No customer profile is linked to this account', 404);

    const id = (customer as any)._id;
    const [ledger, deliveries, payments] = await Promise.all([
      customerLedger(id),
      CustomerDelivery.find({ customer: id, archivedAt: null }).sort({ deliveryDate: -1 }).limit(200).lean(),
      CustomerPayment.find({ customer: id, archivedAt: null }).sort({ paidAt: -1 }).limit(100).lean(),
    ]);

    return ok({ customer, ...ledger, deliveries, payments }, 'Fetched');
  } catch (error: any) {
    return fail(error.message);
  }
}
