import { NextResponse } from 'next/server';
import { Customer } from '@/lib/models';
import { listHandler, createHandler } from '@/lib/api-crud';
import { allCustomerBalances } from '@/lib/customer-ledger';
import { MANAGER_ROLES } from '@/lib/constants';

const OPTS = {
  searchFields: ['name', 'phone', 'email', 'city'],
  filterFields: ['status'],
  baseFilter: { status: { $ne: 'deleted' } },
};

const listCustomers = listHandler(Customer, OPTS, MANAGER_ROLES);

/**
 * The customer list, with each row's khata attached: what is still owed, how
 * much of that is this month, and when they last took something. Managing a
 * customer and chasing their dues is the same job, so both live on one screen.
 */
export async function GET(request: Request) {
  const res = await listCustomers(request);
  if (!res.ok) return res;

  const payload = await res.json();
  const rows = (payload.data ?? []) as { _id: string }[];
  if (!rows.length) return NextResponse.json(payload);

  const balances = new Map((await allCustomerBalances()).map((b) => [b.customerId, b]));
  return NextResponse.json({
    ...payload,
    data: rows.map((row) => {
      const b = balances.get(String(row._id));
      return {
        ...row,
        outstanding: b?.outstanding ?? 0,
        currentDue: b?.currentDue ?? 0,
        previousDue: b?.previousDue ?? 0,
        entries: b?.entries ?? 0,
        lastEntryAt: b?.lastDeliveryAt ?? null,
      };
    }),
  });
}

export const POST = createHandler(Customer, MANAGER_ROLES);
