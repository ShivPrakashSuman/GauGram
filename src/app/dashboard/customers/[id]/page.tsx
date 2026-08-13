"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ResourceTable } from "@/components/dashboard/ResourceTable";
import { fetchApi } from "@/lib/api";
import { fetchDashboardList } from "@/lib/dashboard/api";
import type { DashboardCustomer } from "@/lib/dashboard/entities";
import type { DashboardOrder } from "@/lib/dashboard/types";
import { formatDate, formatPrice } from "@/lib/utils";

export default function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [customer, setCustomer] = useState<DashboardCustomer | null>(null);
  const [orders, setOrders] = useState<DashboardOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [c, o] = await Promise.all([
        fetchApi<DashboardCustomer>(`/customers/${id}`),
        fetchDashboardList<DashboardOrder>("/orders", { customer: id, limit: 50 }),
      ]);
      setCustomer(c);
      setOrders(o.items);
    } catch {
      setCustomer(null);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const orderColumns: ColumnDef<DashboardOrder, unknown>[] = [
    {
      accessorKey: "orderNumber",
      header: "Order",
      cell: ({ row }) => (
        <Link href={`/dashboard/orders/${row.original._id}`} className="text-[#ff5917]">
          {row.original.orderNumber}
        </Link>
      ),
    },
    { accessorKey: "status", header: "Status" },
    {
      accessorKey: "total",
      header: "Total",
      cell: ({ getValue }) => formatPrice((getValue() as number) ?? 0),
    },
    {
      accessorKey: "createdAt",
      header: "Date",
      cell: ({ getValue }) => formatDate(getValue() as string),
    },
  ];

  if (loading) {
    return (
      <DashboardShell title="Customer">
        <div className="dash-skeleton h-48 rounded-lg" />
      </DashboardShell>
    );
  }

  if (!customer) {
    return (
      <DashboardShell title="Customer">
        <p className="text-gray-400">Customer not found.</p>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title={customer.name}>
      <div className="flex flex-wrap gap-3 mb-4">
        <Link href="/dashboard/customers" className="text-sm text-gray-400 hover:text-[#ff5917]">
          ← Customers
        </Link>
        <Link href={`/dashboard/customers/${id}/edit`} className="dash-btn-ghost text-sm">
          Edit
        </Link>
      </div>
      <div className="grid gap-4 lg:grid-cols-3 mb-6">
        <div className="dash-card lg:col-span-1 flex gap-4">
          {customer.avatar?.url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={customer.avatar.url} alt="" className="w-20 h-20 rounded-full object-cover shrink-0" />
          )}
          <dl className="text-sm space-y-1 text-gray-300">
            <div>
              <dt className="text-gray-500">Phone</dt>
              <dd>{customer.phone}</dd>
            </div>
            {customer.email && (
              <div>
                <dt className="text-gray-500">Email</dt>
                <dd>{customer.email}</dd>
              </div>
            )}
            <div>
              <dt className="text-gray-500">Orders / Spent</dt>
              <dd>
                {customer.totalOrders ?? 0} · {formatPrice(customer.totalSpent ?? 0)}
              </dd>
            </div>
          </dl>
        </div>
        <div className="dash-card lg:col-span-2">
          <p className="text-sm text-gray-400">{customer.address}</p>
          {customer.city && <p className="text-sm">{customer.city}</p>}
        </div>
      </div>
      <h3 className="font-semibold mb-3">Order history</h3>
      <ResourceTable data={orders} columns={orderColumns} emptyMessage="No orders for this customer." />
    </DashboardShell>
  );
}
