"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ResourceTable } from "@/components/dashboard/ResourceTable";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { deleteApi, postApi, putApi } from "@/lib/api";
import { exportToCsv, fetchDashboardList, uploadDashboardFile } from "@/lib/dashboard/api";
import type { DashboardCategory } from "@/lib/dashboard/types";

const emptyForm = {
  name: "",
  description: "",
  productType: "both",
  sortOrder: 0,
  isActive: true,
  image: "",
};

export default function CategoriesPage() {
  const [rows, setRows] = useState<DashboardCategory[]>([]);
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
  const [activeFilter, setActiveFilter] = useState<"" | "true" | "false">("");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DashboardCategory | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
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
      if (activeFilter) params.isActive = activeFilter;
      const { items, pagination: p } = await fetchDashboardList<DashboardCategory>(
        "/categories",
        params
      );
      setRows(items);
      setPagination(p);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, activeFilter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, activeFilter]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(row: DashboardCategory) {
    setEditing(row);
    setForm({
      name: row.name,
      description: row.description ?? "",
      productType: row.productType ?? "both",
      sortOrder: row.sortOrder ?? 0,
      isActive: row.isActive !== false,
      image: row.image ?? "",
    });
    setModalOpen(true);
  }

  async function onImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await uploadDashboardFile(file, "products");
      setForm((f) => ({ ...f, image: res.url }));
    } catch {
      /* ignore */
    }
  }

  async function saveCategory(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await putApi(`/categories/${editing._id}`, form);
      } else {
        await postApi("/categories", form);
      }
      setModalOpen(false);
      load();
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(row: DashboardCategory) {
    await putApi(`/categories/${row._id}`, { isActive: !row.isActive });
    load();
  }

  async function confirmDelete() {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await deleteApi(`/categories/${deleteId}`);
      setDeleteId(null);
      load();
    } finally {
      setDeleting(false);
    }
  }

  const columns = useMemo<ColumnDef<DashboardCategory, unknown>[]>(
    () => [
      {
        id: "image",
        header: "Image",
        cell: ({ row }) =>
          row.original.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={row.original.image} alt="" className="dash-thumb" />
          ) : (
            "—"
          ),
      },
      { accessorKey: "name", header: "Name" },
      { accessorKey: "slug", header: "Slug" },
      { accessorKey: "productType", header: "Type" },
      {
        accessorKey: "isActive",
        header: "Status",
        cell: ({ row }) => (
          <span
            className={
              row.original.isActive !== false ? "dash-badge dash-badge-success" : "dash-badge dash-badge-warning"
            }
          >
            {row.original.isActive !== false ? "Active" : "Inactive"}
          </span>
        ),
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="dash-btn-ghost text-xs py-1 px-2" onClick={() => openEdit(row.original)}>
              Edit
            </button>
            <button
              type="button"
              className="dash-btn-ghost text-xs py-1 px-2"
              onClick={() => toggleActive(row.original)}
            >
              {row.original.isActive !== false ? "Deactivate" : "Activate"}
            </button>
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
    <DashboardShell title="Categories">
      <div className="flex flex-col sm:flex-row justify-between gap-3 mb-4">
        <div className="flex flex-wrap gap-2">
          <select
            className="dash-input w-auto"
            value={activeFilter}
            onChange={(e) => setActiveFilter(e.target.value as "" | "true" | "false")}
          >
            <option value="">All statuses</option>
            <option value="true">Active only</option>
            <option value="false">Inactive only</option>
          </select>
        </div>
        <button type="button" className="dash-btn-primary text-sm shrink-0" onClick={openCreate}>
          + Add category
        </button>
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
              { key: "slug", label: "Slug" },
              { key: "productType", label: "Type" },
            ],
            "categories.csv"
          )
        }
        emptyMessage="No categories yet. Create your first category."
      />

      {modalOpen && (
        <div className="dash-modal-overlay" role="dialog" aria-modal="true">
          <div className="dash-modal max-w-lg w-full">
            <h3 className="text-lg font-semibold mb-4">{editing ? "Edit category" : "New category"}</h3>
            <form onSubmit={saveCategory} className="dash-form-grid">
              <div>
                <label className="dash-label">Name *</label>
                <input
                  className="dash-input"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div>
                <label className="dash-label">Product type</label>
                <select
                  className="dash-input"
                  value={form.productType}
                  onChange={(e) => setForm((f) => ({ ...f, productType: e.target.value }))}
                >
                  <option value="dairy">Dairy</option>
                  <option value="bakery">Bakery</option>
                  <option value="both">Both</option>
                </select>
              </div>
              <div className="col-span-full">
                <label className="dash-label">Description</label>
                <textarea
                  className="dash-input"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div>
                <label className="dash-label">Sort order</label>
                <input
                  className="dash-input"
                  type="number"
                  value={form.sortOrder}
                  onChange={(e) => setForm((f) => ({ ...f, sortOrder: Number(e.target.value) }))}
                />
              </div>
              <div className="flex items-center gap-2 pt-6">
                <input
                  id="cat-active"
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                />
                <label htmlFor="cat-active" className="text-sm">
                  Active
                </label>
              </div>
              <div className="col-span-full">
                <label className="dash-label">Image</label>
                {form.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={form.image} alt="" className="dash-thumb mb-2" />
                )}
                <input type="file" accept="image/*" onChange={onImage} />
              </div>
              <div className="flex justify-end gap-2 col-span-full mt-2">
                <button type="button" className="dash-btn-ghost" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="dash-btn-primary" disabled={saving}>
                  {saving ? "Saving…" : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete category"
        message="This will permanently remove the category. Products may lose their category link."
        onCancel={() => setDeleteId(null)}
        onConfirm={confirmDelete}
        loading={deleting}
      />
    </DashboardShell>
  );
}
