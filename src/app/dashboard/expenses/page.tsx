"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ResourceTable } from "@/components/dashboard/ResourceTable";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { deleteApi, fetchApi, postApi, putApi } from "@/lib/api";
import { exportToCsv, fetchDashboardList } from "@/lib/dashboard/api";
import { EXPENSE_CATEGORIES, type DashboardExpense } from "@/lib/dashboard/entities";
import { formatDate, formatPrice } from "@/lib/utils";

const emptyForm = {
  title: "",
  category: "other",
  amount: 0,
  expenseDate: new Date().toISOString().slice(0, 10),
  paymentMode: "cash",
  reference: "",
  notes: "",
};

interface ExpenseSummary {
  byCategory: Array<{ _id: string; total: number; count: number }>;
  grandTotal: number;
}

export default function ExpensesPage() {
  const [rows, setRows] = useState<DashboardExpense[]>([]);
  const [summary, setSummary] = useState<ExpenseSummary | null>(null);
  const [pagination, setPagination] = useState<{
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  }>();
  const [page, setPage] = useState(1);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DashboardExpense | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const monthStart = useMemo(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page, limit: 20 };
      if (categoryFilter) params.category = categoryFilter;
      const [list, analytics] = await Promise.all([
        fetchDashboardList<DashboardExpense>("/expenses", params),
        fetchApi<ExpenseSummary>("/analytics/expenses", { from: monthStart }).catch(() => null),
      ]);
      setRows(list.items);
      setPagination(list.pagination);
      setSummary(analytics);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [page, categoryFilter, monthStart]);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(row: DashboardExpense) {
    setEditing(row);
    setForm({
      title: row.title,
      category: row.category,
      amount: row.amount,
      expenseDate: row.expenseDate ? new Date(row.expenseDate).toISOString().slice(0, 10) : emptyForm.expenseDate,
      paymentMode: row.paymentMode ?? "cash",
      reference: row.reference ?? "",
      notes: row.notes ?? "",
    });
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const payload = { ...form, amount: Number(form.amount) };
    try {
      if (editing) await putApi(`/expenses/${editing._id}`, payload);
      else await postApi("/expenses", payload);
      setModalOpen(false);
      load();
    } finally {
      setSaving(false);
    }
  }

  const categoryLabel = (id: string) => EXPENSE_CATEGORIES.find((c) => c.value === id)?.label ?? id;

  const columns = useMemo<ColumnDef<DashboardExpense, unknown>[]>(
    () => [
      { accessorKey: "title", header: "Title" },
      {
        accessorKey: "category",
        header: "Category",
        cell: ({ getValue }) => categoryLabel(getValue() as string),
      },
      {
        accessorKey: "amount",
        header: "Amount",
        cell: ({ getValue }) => formatPrice(getValue() as number),
      },
      {
        accessorKey: "expenseDate",
        header: "Date",
        cell: ({ getValue }) => formatDate(getValue() as string),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <div className="flex gap-2">
            <button type="button" className="dash-btn-ghost text-xs" onClick={() => openEdit(row.original)}>
              Edit
            </button>
            <button type="button" className="dash-btn-danger text-xs" onClick={() => setDeleteId(row.original._id)}>
              Delete
            </button>
          </div>
        ),
      },
    ],
    []
  );

  const monthCats = ["salary", "packaging", "delivery", "maintenance"];

  return (
    <DashboardShell title="Expenses">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 mb-4">
        <div className="dash-card">
          <p className="text-xs text-gray-500">This month total</p>
          <p className="text-xl font-semibold">{formatPrice(summary?.grandTotal ?? 0)}</p>
        </div>
        {monthCats.map((cat) => {
          const row = summary?.byCategory?.find((c) => c._id === cat);
          return (
            <div key={cat} className="dash-card">
              <p className="text-xs text-gray-500">{categoryLabel(cat)}</p>
              <p className="text-lg font-semibold">{formatPrice(row?.total ?? 0)}</p>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-3 mb-4 justify-between">
        <select className="dash-input w-auto" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="">All categories</option>
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
        <button type="button" className="dash-btn-primary text-sm" onClick={openCreate}>
          + Add expense
        </button>
      </div>
      <ResourceTable
        data={rows}
        columns={columns}
        pagination={pagination}
        loading={loading}
        onPageChange={setPage}
        onExport={() =>
          exportToCsv(rows as unknown as Record<string, unknown>[], [
            { key: "title", label: "Title" },
            { key: "category", label: "Category" },
            { key: "amount", label: "Amount" },
          ], "expenses.csv")
        }
      />
      {modalOpen && (
        <div className="dash-modal-overlay">
          <div className="dash-modal max-w-md w-full">
            <h3 className="text-lg font-semibold mb-4">{editing ? "Edit expense" : "New expense"}</h3>
            <form onSubmit={save} className="dash-form-grid">
              <div className="col-span-full">
                <label className="dash-label">Title *</label>
                <input className="dash-input" required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
              </div>
              <div>
                <label className="dash-label">Category</label>
                <select className="dash-input" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="dash-label">Amount *</label>
                <input className="dash-input" type="number" required value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: Number(e.target.value) }))} />
              </div>
              <div>
                <label className="dash-label">Date</label>
                <input className="dash-input" type="date" value={form.expenseDate} onChange={(e) => setForm((f) => ({ ...f, expenseDate: e.target.value }))} />
              </div>
              <div className="flex gap-2 col-span-full justify-end">
                <button type="button" className="dash-btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="dash-btn-primary" disabled={saving}>Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete expense"
        message="Remove this expense?"
        onCancel={() => setDeleteId(null)}
        onConfirm={async () => {
          if (!deleteId) return;
          setDeleting(true);
          try {
            await deleteApi(`/expenses/${deleteId}`);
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
