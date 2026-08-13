import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Customer, CustomerDelivery, CustomerPayment } from '@/lib/models';
import { MANAGER_ROLES } from '@/lib/constants';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { customerLedger } from '@/lib/customer-ledger';

// One customer's complete khata: month summaries plus the entries behind them.
export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Customer not found', 404);

    const customer = await Customer.findById(id).select('name phone email address city').lean();
    if (!customer) return fail('Customer not found', 404);

    const { searchParams } = new URL(request.url);
    const monthKey = searchParams.get('month');
    // Cleared months are hidden unless asked for — that is the point of clearing.
    const archived = searchParams.get('archived') === 'true' ? { $ne: null } : null;
    const deliveryFilter: any = { customer: id, archivedAt: archived };
    const paymentFilter: any = { customer: id, archivedAt: archived };
    if (monthKey) {
      deliveryFilter.monthKey = monthKey;
      paymentFilter.monthKey = monthKey;
    }

    const [ledger, deliveries, payments] = await Promise.all([
      customerLedger(id),
      CustomerDelivery.find(deliveryFilter).sort({ deliveryDate: -1 }).limit(300).lean(),
      CustomerPayment.find(paymentFilter).sort({ paidAt: -1 }).limit(300).lean(),
    ]);

    return ok({ customer, ...ledger, deliveries, payments }, 'Fetched');
  } catch (error: any) {
    return fail(error.message);
  }
}
