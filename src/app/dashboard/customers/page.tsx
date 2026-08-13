"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ResourceTable } from "@/components/dashboard/ResourceTable";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { deleteApi } from "@/lib/api";
import { exportToCsv, fetchDashboardList } from "@/lib/dashboard/api";
import type { DashboardCustomer } from "@/lib/dashboard/entities";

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

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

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
      { accessorKey: "email", header: "Email" },
      { accessorKey: "city", header: "City" },
      { accessorKey: "totalOrders", header: "Orders" },
      { accessorKey: "status", header: "Status" },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-2">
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

  return (
    <DashboardShell title="Customers">
      <div className="flex flex-col sm:flex-row justify-between gap-3 mb-4">
        <select className="dash-input w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <Link href="/dashboard/customers/new" className="dash-btn-primary text-sm shrink-0 text-center">
          + Add customer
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
          ], "customers.csv")
        }
      />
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
