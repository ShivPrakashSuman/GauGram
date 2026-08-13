"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ResourceTable } from "@/components/dashboard/ResourceTable";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { deleteApi } from "@/lib/api";
import { fetchDashboardList } from "@/lib/dashboard/api";
import type { DashboardBlog } from "@/lib/dashboard/entities";

export default function BlogsPage() {
  const [rows, setRows] = useState<DashboardBlog[]>([]);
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
      const { items, pagination: p } = await fetchDashboardList<DashboardBlog>("/blogs", params);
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

  const columns = useMemo<ColumnDef<DashboardBlog, unknown>[]>(
    () => [
      {
        id: "cover",
        header: "",
        cell: ({ row }) =>
          row.original.coverImage?.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={row.original.coverImage.url} alt="" className="dash-thumb w-12 h-8 object-cover" />
          ) : (
            "—"
          ),
      },
      { accessorKey: "title", header: "Title" },
      { accessorKey: "slug", header: "Slug" },
      {
        accessorKey: "isPublished",
        header: "Status",
        cell: ({ row }) => (
          <span className={row.original.isPublished ? "dash-badge dash-badge-success" : "dash-badge dash-badge-warning"}>
            {row.original.isPublished ? "Published" : "Draft"}
          </span>
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <div className="flex gap-2">
            <Link href={`/dashboard/blogs/${row.original._id}/edit`} className="dash-btn-ghost text-xs py-1 px-2">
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
    <DashboardShell title="Blog CMS">
      <div className="flex justify-end mb-4">
        <Link href="/dashboard/blogs/new" className="dash-btn-primary text-sm">
          + Add blog post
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
        title="Delete blog"
        message="Remove this blog post?"
        onCancel={() => setDeleteId(null)}
        onConfirm={async () => {
          if (!deleteId) return;
          setDeleting(true);
          try {
            await deleteApi(`/blogs/${deleteId}`);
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
