"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ResourceTable } from "@/components/dashboard/ResourceTable";
import { exportToCsv, fetchDashboardList } from "@/lib/dashboard/api";
import type { DashboardOrder } from "@/lib/dashboard/types";
import { formatDate, formatPrice } from "@/lib/utils";

const ORDER_STATUSES = ["Pending", "Confirmed", "Packed", "Delivered", "Cancelled"];

export default function OrdersPage() {
  const [rows, setRows] = useState<DashboardOrder[]>([]);
  const [pagination, setPagination] = useState<{
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  }>();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page, limit: 20, sortOrder: "desc" };
      if (statusFilter) params.status = statusFilter;
      if (paymentFilter) params.paymentStatus = paymentFilter;
      if (debouncedSearch) params.search = debouncedSearch;
      const { items, pagination: p } = await fetchDashboardList<DashboardOrder>("/orders", params);
      setRows(items);
      setPagination(p);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, paymentFilter, debouncedSearch]);

  useEffect(() => {
    load();
  }, [load]);

  const columns = useMemo<ColumnDef<DashboardOrder, unknown>[]>(
    () => [
      {
        accessorKey: "orderNumber",
        header: "Order #",
        cell: ({ row }) => (
          <Link
            href={`/dashboard/orders/${row.original._id}`}
            className="text-[#ff5917] hover:underline"
          >
            {row.original.orderNumber}
          </Link>
        ),
      },
      {
        id: "customer",
        header: "Customer",
        cell: ({ row }) =>
          row.original.customer?.name ?? row.original.user?.name ?? row.original.user?.email ?? "—",
      },
      { accessorKey: "status", header: "Status" },
      { accessorKey: "paymentStatus", header: "Payment" },
      { accessorKey: "paymentMethod", header: "Method" },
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
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <Link
            href={`/dashboard/orders/${row.original._id}`}
            className="dash-btn-ghost text-xs py-1 px-2 inline-block"
          >
            View
          </Link>
        ),
      },
    ],
    []
  );

  return (
    <DashboardShell title="Orders">
      <div className="flex flex-wrap gap-2 mb-4 items-center">
        <Link href="/dashboard/pos" className="dash-btn-primary text-sm">
          + New Sale
        </Link>
        <select
          className="dash-input w-auto"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          className="dash-input w-auto"
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
        >
          <option value="">All payments</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      <ResourceTable
        data={rows}
        columns={columns}
        pagination={pagination}
        loading={loading}
        search={search}
        onSearchChange={setSearch}
        onPageChange={setPage}
        onExport={() =>
          exportToCsv(
            rows as unknown as Record<string, unknown>[],
            [
              { key: "orderNumber", label: "Order" },
              { key: "status", label: "Status" },
              { key: "total", label: "Total" },
            ],
            "orders.csv"
          )
        }
        emptyMessage="No orders yet."
      />
    </DashboardShell>
  );
}
