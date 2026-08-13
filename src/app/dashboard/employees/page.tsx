"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ResourceTable } from "@/components/dashboard/ResourceTable";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { deleteApi } from "@/lib/api";
import { fetchDashboardList } from "@/lib/dashboard/api";
import type { DashboardEmployee } from "@/lib/dashboard/entities";
import { formatPrice } from "@/lib/utils";

export default function EmployeesPage() {
  const [rows, setRows] = useState<DashboardEmployee[]>([]);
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

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page, limit: 20 };
      if (debouncedSearch) params.search = debouncedSearch;
      const { items, pagination: p } = await fetchDashboardList<DashboardEmployee>("/employees", params);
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

  const columns = useMemo<ColumnDef<DashboardEmployee, unknown>[]>(
    () => [
      {
        id: "name",
        header: "Name",
        cell: ({ row }) => row.original.user?.name ?? row.original.employeeCode ?? "—",
      },
      { accessorKey: "designation", header: "Role" },
      { accessorKey: "department", header: "Dept" },
      {
        accessorKey: "salary",
        header: "Salary",
        cell: ({ getValue }) => formatPrice((getValue() as number) ?? 0),
      },
      {
        accessorKey: "isTeamMember",
        header: "Team",
        cell: ({ getValue }) => ((getValue() as boolean) ? "Yes" : "—"),
      },
      { accessorKey: "status", header: "Status" },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <div className="flex gap-2">
            <Link href={`/dashboard/employees/${row.original._id}/edit`} className="dash-btn-ghost text-xs py-1 px-2">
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
    <DashboardShell title="Employees">
      <div className="flex justify-end mb-4">
        <Link href="/dashboard/employees/new" className="dash-btn-primary text-sm">
          + Add employee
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
      />
      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete employee"
        message="Remove this employee record?"
        onCancel={() => setDeleteId(null)}
        onConfirm={async () => {
          if (!deleteId) return;
          setDeleting(true);
          try {
            await deleteApi(`/employees/${deleteId}`);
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
