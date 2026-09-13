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
import type { DashboardFarmer, FarmerLedger, FarmerMonth } from "@/lib/dashboard/entities";
import { LedgerPaymentDialog } from "@/components/dashboard/LedgerPaymentDialog";
import { formatPrice } from "@/lib/utils";

export default function FarmersPage() {
  const [rows, setRows] = useState<DashboardFarmer[]>([]);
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
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [payFarmer, setPayFarmer] = useState<DashboardFarmer | null>(null);
  const [payLedger, setPayLedger] = useState<{ months: FarmerMonth[]; currentMonthKey: string } | null>(
    null
  );

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  // The dialog shows a month-by-month plan, so it needs the khata behind the row.
  useEffect(() => {
    if (!payFarmer) return;
    let cancelled = false;
    fetchApi<FarmerLedger>(`/milk-collection/farmer/${payFarmer._id}/ledger`)
      .then((ledger) => {
        if (!cancelled) {
          setPayLedger({ months: ledger.months, currentMonthKey: ledger.currentMonth.monthKey });
        }
      })
      .catch(() => {
        if (cancelled) return;
        toast.error("Could not load this farmer's khata");
        setPayFarmer(null);
      });
    return () => {
      cancelled = true;
    };
  }, [payFarmer]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page, limit: 20 };
      if (debouncedSearch) params.search = debouncedSearch;
      const { items, pagination: p } = await fetchDashboardList<DashboardFarmer>("/farmers", params);
      setRows(items);
      setPagination(p);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const columns = useMemo<ColumnDef<DashboardFarmer, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Name",
        cell: ({ row }) => (
          <Link href={`/dashboard/farmers/${row.original._id}`} className="text-[#ff5917] hover:underline">
            {row.original.name}
          </Link>
        ),
      },
      { accessorKey: "phone", header: "Phone" },
      { accessorKey: "village", header: "Village" },
      // Dues, split the way the farmer asks about them: last month's leftover
      // first, then what this month has run up so far.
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
        cell: ({ row }) => (
          <span title={`${formatPrice(row.original.currentEarned ?? 0)} earned · ${formatPrice(row.original.currentPaid ?? 0)} paid`}>
            {formatPrice(row.original.currentDue ?? 0)}
            <span className="text-gray-500 text-xs"> · {(row.original.currentQty ?? 0).toFixed(1)} L</span>
          </span>
        ),
      },
      {
        accessorKey: "totalDue",
        header: "Total due",
        cell: ({ row }) => (
          <span className="font-semibold">
            {formatPrice(row.original.totalDue ?? row.original.balance ?? 0)}
          </span>
        ),
      },
      { accessorKey: "status", header: "Status" },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <div className="flex gap-2">
            <button
              type="button"
              className="dash-btn-primary text-xs py-1 px-2"
              onClick={() => {
                // Cleared here rather than in the effect, so the dialog never
                // opens against the previous farmer's months.
                setPayLedger(null);
                setPayFarmer(row.original);
              }}
            >
              Pay
            </button>
            <Link href={`/dashboard/farmers/${row.original._id}`} className="dash-btn-ghost text-xs py-1 px-2">
              Khata
            </Link>
            <Link href={`/dashboard/farmers/${row.original._id}/edit`} className="dash-btn-ghost text-xs py-1 px-2">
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

  // Totals for what is on screen — with 20 farmers to a page, a figure that
  // silently covered only some of them would be worse than none.
  const totals = rows.reduce(
    (s, r) => ({
      previousDue: s.previousDue + (r.previousDue ?? 0),
      currentDue: s.currentDue + (r.currentDue ?? 0),
      totalDue: s.totalDue + (r.totalDue ?? r.balance ?? 0),
    }),
    { previousDue: 0, currentDue: 0, totalDue: 0 }
  );

  return (
    <DashboardShell title="Farmers">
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
          <p className="text-xs text-gray-500">Total due</p>
          <p className="text-xl font-semibold">{formatPrice(totals.totalDue)}</p>
          <p className="text-[11px] text-gray-500 mt-1">across the {rows.length} farmers shown</p>
        </div>
        <div className="dash-card flex items-end">
          <Link href="/dashboard/farmers/new" className="dash-btn-primary text-sm w-full text-center">
            + Add farmer
          </Link>
        </div>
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
            { key: "village", label: "Village" },
            { key: "previousDue", label: "Previous dues" },
            { key: "currentDue", label: "This month" },
            { key: "totalDue", label: "Total due" },
          ], "farmers.csv")
        }
      />
      {payFarmer && payLedger && (
        <LedgerPaymentDialog
          name={payFarmer.name}
          direction="pay"
          months={payLedger.months}
          currentMonthKey={payLedger.currentMonthKey}
          endpoint="/farmer-payments"
          body={{ farmer: payFarmer._id }}
          onClose={() => setPayFarmer(null)}
          onSaved={load}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete farmer"
        message="Remove this farmer record?"
        onCancel={() => setDeleteId(null)}
        onConfirm={async () => {
          if (!deleteId) return;
          setDeleting(true);
          try {
            await deleteApi(`/farmers/${deleteId}`);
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
