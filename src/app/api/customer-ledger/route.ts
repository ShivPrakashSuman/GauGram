import { connectDB } from '@/lib/db';
import { Customer } from '@/lib/models';
import { MANAGER_ROLES } from '@/lib/constants';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { allCustomerBalances } from '@/lib/customer-ledger';

// Every customer who has a khata, with what they still owe. Customers with no
// entries are included at zero so an admin can start one from this screen.
export async function GET(request: Request) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search')?.trim();
    const onlyDue = searchParams.get('due') === 'true';

    const filter: any = { status: { $ne: 'inactive' } };
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }

    const [customers, balances] = await Promise.all([
      Customer.find(filter).select('name phone email city').sort({ name: 1 }).lean(),
      allCustomerBalances(),
    ]);

    const byId = new Map(balances.map((b) => [b.customerId, b]));
    let rows = customers.map((c: any) => {
      const b = byId.get(String(c._id));
      return {
        _id: String(c._id),
        name: c.name,
        phone: c.phone,
        city: c.city,
        billed: b?.billed ?? 0,
        paid: b?.paid ?? 0,
        outstanding: b?.outstanding ?? 0,
        // Split the same way the khata screen reads it: what was carried in,
        // and what this month has run up so far.
        currentDue: b?.currentDue ?? 0,
        previousDue: b?.previousDue ?? 0,
        entries: b?.entries ?? 0,
        lastDeliveryAt: b?.lastDeliveryAt ?? null,
        lastPaidAt: b?.lastPaidAt ?? null,
      };
    });

    if (onlyDue) rows = rows.filter((r) => r.outstanding > 0);
    rows.sort((a, b) => b.outstanding - a.outstanding);

    const totals = rows.reduce(
      (acc, r) => {
        acc.billed += r.billed;
        acc.paid += r.paid;
        acc.outstanding += r.outstanding;
        acc.currentDue += r.currentDue;
        acc.previousDue += r.previousDue;
        if (r.outstanding > 0) acc.customersWithDue += 1;
        return acc;
      },
      { billed: 0, paid: 0, outstanding: 0, currentDue: 0, previousDue: 0, customersWithDue: 0 }
    );
    for (const key of ['billed', 'paid', 'outstanding', 'currentDue', 'previousDue'] as const) {
      totals[key] = Math.round(totals[key] * 100) / 100;
    }

    return ok({ customers: rows, totals }, 'Fetched');
  } catch (error: any) {
    return fail(error.message);
  }
}
