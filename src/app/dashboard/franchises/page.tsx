"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ResourceTable } from "@/components/dashboard/ResourceTable";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { deleteApi, patchApi, postApi } from "@/lib/api";
import { fetchDashboardList } from "@/lib/dashboard/api";
import { formatDate, getApiErrorMessage } from "@/lib/utils";

interface Franchise {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
  isActive?: boolean;
  createdAt?: string;
}

const emptyForm = { name: "", email: "", phone: "", password: "" };

export default function FranchisesPage() {
  const [rows, setRows] = useState<Franchise[]>([]);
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
  const [debounced, setDebounced] = useState("");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deactivateId, setDeactivateId] = useState<string | null>(null);
  const [deactivating, setDeactivating] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page, limit: 20 };
      if (debounced) params.search = debounced;
      const { items, pagination: p } = await fetchDashboardList<Franchise>("/franchises", params);
      setRows(items);
      setPagination(p);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [page, debounced]);

  useEffect(() => {
    load();
  }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editId) {
        // Backend PATCH accepts name/email/phone (password is not editable here).
        await patchApi(`/franchises/${editId}`, {
          name: form.name,
          email: form.email,
          phone: form.phone,
        });
        toast.success(`Franchise "${form.name}" updated`);
      } else {
        await postApi("/franchises", form);
        toast.success(`Franchise "${form.name}" created`);
      }
      setModalOpen(false);
      setEditId(null);
      setForm(emptyForm);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err, editId ? "Could not update franchise" : "Could not create franchise"));
    } finally {
      setSaving(false);
    }
  }

  function openEdit(f: Franchise) {
    setEditId(f._id);
    setForm({ name: f.name, email: f.email ?? "", phone: f.phone ?? "", password: "" });
    setModalOpen(true);
  }

  const columns = useMemo<ColumnDef<Franchise, unknown>[]>(
    () => [
      { accessorKey: "name", header: "Franchise / Shop" },
      { accessorKey: "email", header: "Email", cell: ({ getValue }) => (getValue() as string) || "—" },
      { accessorKey: "phone", header: "Phone", cell: ({ getValue }) => (getValue() as string) || "—" },
      {
        accessorKey: "isActive",
        header: "Status",
        cell: ({ getValue }) =>
          getValue() === false ? (
            <span className="text-red-400">Inactive</span>
          ) : (
            <span className="text-green-400">Active</span>
          ),
      },
      {
        accessorKey: "createdAt",
        header: "Created",
        cell: ({ getValue }) => (getValue() ? formatDate(getValue() as string) : "—"),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) =>
          row.original.isActive === false ? null : (
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                className="dash-btn-ghost text-xs"
                onClick={() => openEdit(row.original)}
              >
                Edit
              </button>
              <button
                type="button"
                className="dash-btn-danger text-xs"
                onClick={() => setDeactivateId(row.original._id)}
              >
                Deactivate
              </button>
            </div>
          ),
      },
    ],
    []
  );

  return (
    <DashboardShell title="Franchises">
      <div className="dash-card mb-4">
        <p className="text-sm text-gray-400">
          Each franchise is a separate shop with its own dashboard login. Its
          products, customers, farmers, orders and reports are fully isolated —
          only you (super admin) can see across all of them.
        </p>
      </div>

      <div className="flex justify-end mb-4">
        <button
          type="button"
          className="dash-btn-primary text-sm"
          onClick={() => {
            setEditId(null);
            setForm(emptyForm);
            setModalOpen(true);
          }}
        >
          + New Franchise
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
        emptyMessage="No franchises yet."
      />

      {modalOpen && (
        <div className="dash-modal-overlay">
          <div className="dash-modal max-w-md w-full">
            <h3 className="text-lg font-semibold mb-4">{editId ? "Edit franchise" : "New franchise"}</h3>
            <form onSubmit={save} className="dash-form-grid">
              <div className="col-span-full">
                <label className="dash-label">Shop / owner name *</label>
                <input
                  className="dash-input"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div>
                <label className="dash-label">Email *</label>
                <input
                  className="dash-input"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                />
              </div>
              <div>
                <label className="dash-label">Phone *</label>
                <input
                  className="dash-input"
                  required
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                />
              </div>
              {!editId && (
                <div className="col-span-full">
                  <label className="dash-label">Login password *</label>
                  <input
                    className="dash-input"
                    type="text"
                    required
                    minLength={6}
                    placeholder="min 6 characters"
                    value={form.password}
                    onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Share this email + password with the franchise owner to log in.
                  </p>
                </div>
              )}
              <div className="flex gap-2 col-span-full justify-end">
                <button
                  type="button"
                  className="dash-btn-ghost"
                  onClick={() => {
                    setModalOpen(false);
                    setEditId(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="dash-btn-primary" disabled={saving}>
                  {saving ? (editId ? "Saving…" : "Creating…") : editId ? "Save changes" : "Create franchise"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deactivateId)}
        title="Deactivate franchise"
        message="The franchise owner will no longer be able to log in. Their data is kept. Continue?"
        onCancel={() => setDeactivateId(null)}
        onConfirm={async () => {
          if (!deactivateId) return;
          setDeactivating(true);
          try {
            await deleteApi(`/franchises/${deactivateId}`);
            toast.success("Franchise deactivated");
            setDeactivateId(null);
            load();
          } catch (err) {
            toast.error(getApiErrorMessage(err, "Could not deactivate"));
          } finally {
            setDeactivating(false);
          }
        }}
        loading={deactivating}
      />
    </DashboardShell>
  );
}
