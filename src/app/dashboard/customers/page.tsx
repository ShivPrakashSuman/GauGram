"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ResourceTable } from "@/components/dashboard/ResourceTable";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { toast } from "sonner";
import { deleteApi, fetchApi } from "@/lib/api";
import { exportToCsv, fetchDashboardList } from "@/lib/dashboard/api";
import { LedgerPaymentDialog } from "@/components/dashboard/LedgerPaymentDialog";
import type { CustomerLedger, CustomerMonth, DashboardCustomer } from "@/lib/dashboard/entities";
import { formatDate, formatPrice } from "@/lib/utils";

export default function CustomersPage() {
  const [rows, setRows] = useState<DashboardCustomer[]>([]);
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
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [payCustomer, setPayCustomer] = useState<DashboardCustomer | null>(null);
  const [payLedger, setPayLedger] = useState<{ months: CustomerMonth[]; currentMonthKey: string } | null>(
    null
  );

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  // The dialog settles month by month, so it needs the khata behind the row.
  useEffect(() => {
    if (!payCustomer) return;
    let cancelled = false;
    fetchApi<CustomerLedger>(`/customer-ledger/${payCustomer._id}`)
      .then((ledger) => {
        if (!cancelled) {
          setPayLedger({ months: ledger.months, currentMonthKey: ledger.currentMonth.monthKey });
        }
      })
      .catch(() => {
        if (cancelled) return;
        toast.error("Could not load this customer's khata");
        setPayCustomer(null);
      });
    return () => {
      cancelled = true;
    };
  }, [payCustomer]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page, limit: 20 };
      if (debouncedSearch) params.search = debouncedSearch;
      if (statusFilter) params.status = statusFilter;
      const { items, pagination: p } = await fetchDashboardList<DashboardCustomer>("/customers", params);
      setRows(items);
      setPagination(p);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter]);

  const columns = useMemo<ColumnDef<DashboardCustomer, unknown>[]>(
    () => [
      {
        id: "avatar",
        header: "",
        cell: ({ row }) =>
          row.original.avatar?.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={row.original.avatar.url} alt="" className="dash-thumb w-10 h-10 rounded-full" />
          ) : (
            "—"
          ),
      },
      {
        accessorKey: "name",
        header: "Name",
        cell: ({ row }) => (
          <Link href={`/dashboard/customers/${row.original._id}`} className="text-[#ff5917] hover:underline">
            {row.original.name}
          </Link>
        ),
      },
      { accessorKey: "phone", header: "Phone" },
      { accessorKey: "city", header: "City" },
      // The khata, where the customer is actually managed from.
      {
        accessorKey: "previousDue",
        header: "Previous dues",
        cell: ({ getValue }) => {
          const value = (getValue() as number) ?? 0;
          return (
            <span className={value > 0 ? "text-amber-400" : "text-gray-500"}>
              {formatPrice(value)}
            </span>
          );
        },
      },
      {
        accessorKey: "currentDue",
        header: "This month",
        cell: ({ getValue }) => formatPrice((getValue() as number) ?? 0),
      },
      {
        accessorKey: "outstanding",
        header: "Outstanding",
        cell: ({ row }) => {
          const value = row.original.outstanding ?? 0;
          return (
            <span
              className={
                value > 0 ? "dash-badge dash-badge-warning" : "dash-badge dash-badge-success"
              }
            >
              {formatPrice(value)}
            </span>
          );
        },
      },
      {
        accessorKey: "lastEntryAt",
        header: "Last entry",
        cell: ({ getValue }) => (getValue() ? formatDate(getValue() as string) : "—"),
      },
      { accessorKey: "totalOrders", header: "Orders" },
      { accessorKey: "status", header: "Status" },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="dash-btn-primary text-xs py-1 px-2"
              onClick={() => {
                // Cleared here rather than in the effect, so the dialog never
                // opens against the previous customer's months.
                setPayLedger(null);
                setPayCustomer(row.original);
              }}
            >
              Receive
            </button>
            <Link href={`/dashboard/customer-ledger/${row.original._id}`} className="dash-btn-ghost text-xs py-1 px-2">
              Khata
            </Link>
            <Link href={`/dashboard/customers/${row.original._id}/edit`} className="dash-btn-ghost text-xs py-1 px-2">
              Edit
            </Link>
            <button type="button" className="dash-btn-danger text-xs py-1 px-2" onClick={() => setDeleteId(row.original._id)}>
              Delete
            </button>
          </div>
        ),
      },
    ],
    []
  );

  // Totals for what is on screen — with 20 customers to a page, a figure that
  // silently covered only some of them would be worse than none.
  const totals = rows.reduce(
    (s, r) => ({
      previousDue: s.previousDue + (r.previousDue ?? 0),
      currentDue: s.currentDue + (r.currentDue ?? 0),
      outstanding: s.outstanding + (r.outstanding ?? 0),
      withDue: s.withDue + ((r.outstanding ?? 0) > 0 ? 1 : 0),
    }),
    { previousDue: 0, currentDue: 0, outstanding: 0, withDue: 0 }
  );

  return (
    <DashboardShell title="Customers">
      <div className="grid gap-4 sm:grid-cols-4 mb-4">
        <div className="dash-card">
          <p className="text-xs text-gray-500">Previous dues</p>
          <p className="text-xl font-semibold text-amber-400">{formatPrice(totals.previousDue)}</p>
        </div>
        <div className="dash-card">
          <p className="text-xs text-gray-500">This month</p>
          <p className="text-xl font-semibold">{formatPrice(totals.currentDue)}</p>
        </div>
        <div className="dash-card">
          <p className="text-xs text-gray-500">Outstanding</p>
          <p className="text-xl font-semibold">{formatPrice(totals.outstanding)}</p>
          <p className="text-[11px] text-gray-500 mt-1">
            {totals.withDue} of the {rows.length} shown owe something
          </p>
        </div>
        <div className="dash-card flex items-end">
          <Link href="/dashboard/customers/new" className="dash-btn-primary text-sm w-full text-center">
            + Add customer
          </Link>
        </div>
      </div>
      <div className="flex flex-col sm:flex-row justify-between gap-3 mb-4">
        <select className="dash-input w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <Link href="/dashboard/customer-ledger" className="dash-btn-ghost text-sm shrink-0 text-center">
          Open khata overview →
        </Link>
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
          exportToCsv(rows as unknown as Record<string, unknown>[], [
            { key: "name", label: "Name" },
            { key: "phone", label: "Phone" },
            { key: "email", label: "Email" },
            { key: "previousDue", label: "Previous dues" },
            { key: "currentDue", label: "This month" },
            { key: "outstanding", label: "Outstanding" },
          ], "customers.csv")
        }
      />
      {payCustomer && payLedger && (
        <LedgerPaymentDialog
          name={payCustomer.name}
          direction="receive"
          months={payLedger.months}
          currentMonthKey={payLedger.currentMonthKey}
          endpoint="/customer-payments"
          body={{ customer: payCustomer._id }}
          onClose={() => setPayCustomer(null)}
          onSaved={load}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete customer"
        message="Permanently remove this customer record?"
        onCancel={() => setDeleteId(null)}
        onConfirm={async () => {
          if (!deleteId) return;
          setDeleting(true);
          try {
            await deleteApi(`/customers/${deleteId}`);
            setDeleteId(null);
            load();
          } finally {
            setDeleting(false);
          }
        }}
        loading={deleting}
      />
    </DashboardShell>
  );
}
