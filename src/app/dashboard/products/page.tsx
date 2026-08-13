"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ResourceTable } from "@/components/dashboard/ResourceTable";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { deleteApi } from "@/lib/api";
import { exportToCsv, fetchDashboardList } from "@/lib/dashboard/api";
import type { DashboardProduct } from "@/lib/dashboard/types";
import { formatPrice } from "@/lib/utils";

export default function ProductsPage() {
  const [rows, setRows] = useState<DashboardProduct[]>([]);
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
  const [statusFilter, setStatusFilter] = useState("all");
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
      const params: Record<string, string | number> = {
        page,
        limit: 20,
        status: statusFilter,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      const { items, pagination: p } = await fetchDashboardList<DashboardProduct>(
        "/products",
        params
      );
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

  async function confirmDelete() {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await deleteApi(`/products/${deleteId}`);
      setDeleteId(null);
      load();
    } finally {
      setDeleting(false);
    }
  }

  const columns = useMemo<ColumnDef<DashboardProduct, unknown>[]>(
    () => [
      {
        id: "thumb",
        header: "Image",
        cell: ({ row }) => {
          const url = row.original.images?.[0]?.url;
          return url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="" className="dash-thumb" />
          ) : (
            "—"
          );
        },
      },
      { accessorKey: "name", header: "Name" },
      {
        id: "category",
        header: "Category",
        cell: ({ row }) => {
          const c = row.original.category;
          return typeof c === "object" && c?.name ? c.name : "—";
        },
      },
      {
        accessorKey: "sellingPrice",
        header: "Price",
        cell: ({ getValue }) => formatPrice(getValue() as number),
      },
      { accessorKey: "stockQty", header: "Stock" },
      { accessorKey: "productType", header: "Type" },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <span
            className={
              row.original.status === "active"
                ? "dash-badge dash-badge-success"
                : "dash-badge dash-badge-warning"
            }
          >
            {row.original.status ?? "active"}
          </span>
        ),
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/dashboard/products/${row.original._id}/edit`}
              className="dash-btn-ghost text-xs py-1 px-2 inline-block"
            >
              Edit
            </Link>
            <button
              type="button"
              className="dash-btn-danger text-xs py-1 px-2"
              onClick={() => setDeleteId(row.original._id)}
            >
              Delete
            </button>
          </div>
        ),
      },
    ],
    []
  );

  return (
    <DashboardShell title="Products">
      <div className="flex flex-col sm:flex-row justify-between gap-3 mb-4">
        <div className="flex flex-wrap gap-2">
          <select
            className="dash-input w-auto"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <span className="text-gray-400 text-sm self-center">
            {pagination?.total ?? 0} products
          </span>
        </div>
        <Link href="/dashboard/products/new" className="dash-btn-primary text-sm shrink-0 text-center">
          + Add product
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
          exportToCsv(
            rows as unknown as Record<string, unknown>[],
            [
              { key: "name", label: "Name" },
              { key: "sku", label: "SKU" },
              { key: "sellingPrice", label: "Price" },
              { key: "stockQty", label: "Stock" },
            ],
            "products.csv"
          )
        }
        emptyMessage="No products found."
      />

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete product"
        message="This will soft-delete the product. It will no longer appear on the storefront."
        onCancel={() => setDeleteId(null)}
        onConfirm={confirmDelete}
        loading={deleting}
      />
    </DashboardShell>
  );
}
