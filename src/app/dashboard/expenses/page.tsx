"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ResourceTable } from "@/components/dashboard/ResourceTable";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { RangePicker, defaultRange, describeRange, type DateRange } from "@/components/dashboard/RangePicker";
import { deleteApi, fetchApi, postApi, putApi } from "@/lib/api";
import { exportToCsv, fetchDashboardList } from "@/lib/dashboard/api";
import { EXPENSE_CATEGORIES, type DashboardExpense } from "@/lib/dashboard/entities";
import { formatDate, formatPrice, getApiErrorMessage, toDateInput } from "@/lib/utils";

const PAYMENT_MODES = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "bank", label: "Bank" },
  { value: "card", label: "Card" },
];

const emptyForm = {
  title: "",
  category: "other",
  amount: "",
  expenseDate: toDateInput(),
  paymentMode: "cash",
  reference: "",
  notes: "",
};

interface ExpenseSummary {
  byCategory: Array<{ _id: string; total: number; count: number }>;
  grandTotal: number;
  count: number;
  average: number;
  previousTotal: number;
}

const categoryLabel = (id: string) =>
  EXPENSE_CATEGORIES.find((c) => c.value === id)?.label ?? id;

export default function ExpensesPage() {
  const [range, setRange] = useState<DateRange>(defaultRange);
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
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DashboardExpense | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    if (!range.from || !range.to) return;
    setLoading(true);
    try {
      // The same window feeds the totals and the rows, so the two always agree —
      // the cards used to say "this month" above a list of everything ever spent.
      const params: Record<string, string | number> = {
        page,
        limit: 20,
        from: range.from,
        to: range.to,
      };
      if (categoryFilter) params.category = categoryFilter;
      if (debouncedSearch) params.search = debouncedSearch;

      const [list, analytics] = await Promise.all([
        fetchDashboardList<DashboardExpense>("/expenses", params),
        fetchApi<ExpenseSummary>("/analytics/expenses", {
          from: range.from,
          to: range.to,
        }).catch(() => null),
      ]);
      setRows(list.items);
      setPagination(list.pagination);
      setSummary(analytics);
    } catch (err) {
      setRows([]);
      toast.error(getApiErrorMessage(err, "Could not load expenses"));
    } finally {
      setLoading(false);
    }
  }, [page, categoryFilter, debouncedSearch, range]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [categoryFilter, debouncedSearch, range]);

  function openCreate() {
    setEditing(null);
    setForm({ ...emptyForm, expenseDate: toDateInput() });
    setModalOpen(true);
  }

  function openEdit(row: DashboardExpense) {
    setEditing(row);
    setForm({
      title: row.title,
      category: row.category,
      amount: String(row.amount ?? ""),
      expenseDate: row.expenseDate ? toDateInput(new Date(row.expenseDate)) : toDateInput(),
      paymentMode: row.paymentMode ?? "cash",
      reference: row.reference ?? "",
      notes: row.notes ?? "",
    });
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const amount = Number(form.amount);
    if (!form.title.trim()) {
      toast.error("Give the expense a title");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Enter an amount greater than 0");
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, title: form.title.trim(), amount };
      if (editing) await putApi(`/expenses/${editing._id}`, payload);
      else await postApi("/expenses", payload);
      toast.success(editing ? "Expense updated" : "Expense added");
      setModalOpen(false);
      await load();
    } catch (err) {
      // A rejected save used to vanish silently and the dialog just sat there.
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const byCategory = useMemo(() => {
    const total = summary?.grandTotal ?? 0;
    return (summary?.byCategory ?? []).map((c) => ({
      ...c,
      label: categoryLabel(c._id),
      share: total > 0 ? Math.round((c.total / total) * 100) : 0,
    }));
  }, [summary]);

  const change = useMemo(() => {
    if (!summary?.previousTotal) return null;
    const diff = ((summary.grandTotal - summary.previousTotal) / summary.previousTotal) * 100;
    return Math.round(diff * 10) / 10;
  }, [summary]);

  const columns = useMemo<ColumnDef<DashboardExpense, unknown>[]>(
    () => [
      {
        accessorKey: "expenseDate",
        header: "Date",
        cell: ({ getValue }) => (getValue() ? formatDate(getValue() as string) : "—"),
      },
      {
        accessorKey: "title",
        header: "Spent on",
        cell: ({ row }) => (
          <span>
            {row.original.title}
            {row.original.notes && (
              <span className="block text-[11px] text-gray-500">{row.original.notes}</span>
            )}
          </span>
        ),
      },
      {
        accessorKey: "category",
        header: "Category",
        cell: ({ getValue }) => categoryLabel(getValue() as string),
      },
      {
        accessorKey: "paymentMode",
        header: "Paid by",
        cell: ({ row }) => (
          <span className="capitalize">
            {row.original.paymentMode ?? "cash"}
            {row.original.reference && (
              <span className="block text-[11px] text-gray-500">{row.original.reference}</span>
            )}
          </span>
        ),
      },
      {
        accessorKey: "amount",
        header: "Amount",
        cell: ({ getValue }) => (
          <span className="font-medium">{formatPrice(getValue() as number)}</span>
        ),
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

  return (
    <DashboardShell title="Expenses">
      <RangePicker value={range} onChange={setRange}>
        <button type="button" className="dash-btn-primary" onClick={openCreate}>
          + Add expense
        </button>
      </RangePicker>

      <div className="grid gap-3 sm:grid-cols-3 mb-4">
        <div className="dash-card">
          <p className="text-xs text-gray-500">Spent in this period</p>
          <p className="text-2xl font-semibold text-red-400">{formatPrice(summary?.grandTotal ?? 0)}</p>
          <p className="text-[11px] text-gray-500 mt-1">
            {summary?.count ?? 0} entries · {describeRange(range)}
          </p>
        </div>
        <div className="dash-card">
          <p className="text-xs text-gray-500">Compared with the period before</p>
          {change === null ? (
            <p className="text-2xl font-semibold text-gray-500">—</p>
          ) : (
            <p className={`text-2xl font-semibold ${change > 0 ? "text-red-400" : "text-green-400"}`}>
              {change > 0 ? "▲" : "▼"} {Math.abs(change)}%
            </p>
          )}
          <p className="text-[11px] text-gray-500 mt-1">
            was {formatPrice(summary?.previousTotal ?? 0)}
          </p>
        </div>
        <div className="dash-card">
          <p className="text-xs text-gray-500">Average entry</p>
          <p className="text-2xl font-semibold">{formatPrice(summary?.average ?? 0)}</p>
          <p className="text-[11px] text-gray-500 mt-1">
            biggest head: {byCategory[0]?.label ?? "—"}
          </p>
        </div>
      </div>

      {/* Where the money went, largest first — every category, not a fixed four. */}
      <div className="dash-card mb-4">
        <h3 className="text-sm font-medium text-gray-400 mb-3">Where the money went</h3>
        {byCategory.length === 0 ? (
          <p className="text-gray-500 text-sm">Nothing recorded in this period.</p>
        ) : (
          <div className="space-y-2">
            {byCategory.map((c) => (
              <button
                key={c._id}
                type="button"
                className="w-full text-left"
                onClick={() => setCategoryFilter(categoryFilter === c._id ? "" : c._id)}
                title="Click to filter the list below"
              >
                <div className="flex justify-between text-sm">
                  <span className={categoryFilter === c._id ? "text-[#ff5917]" : ""}>
                    {c.label} <span className="text-gray-500">({c.count})</span>
                  </span>
                  <span className="tabular-nums">
                    {formatPrice(c.total)} <span className="text-gray-500">· {c.share}%</span>
                  </span>
                </div>
                <div className="h-1.5 mt-1 rounded bg-white/5 overflow-hidden">
                  <div
                    className="h-full bg-[#ff5917]"
                    style={{ width: `${Math.max(2, c.share)}%` }}
                  />
                </div>
              </button>
            ))}
          </div>
        )}
        <p className="text-[11px] text-gray-500 mt-3">
          Milk bought from farmers is not an expense entry — it is the cost of the goods themselves and
          is tracked in{" "}
          <Link href="/dashboard/milk-collection" className="text-[#ff5917]">
            Milk Collection
          </Link>
          . Both are subtracted on the{" "}
          <Link href="/dashboard/profit-loss" className="text-[#ff5917]">
            Profit &amp; Loss
          </Link>{" "}
          page.
        </p>
      </div>

      <div className="flex flex-wrap gap-3 mb-4 justify-between">
        <select
          className="dash-input w-auto"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="">All categories</option>
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
        {categoryFilter && (
          <button type="button" className="dash-btn-ghost text-sm" onClick={() => setCategoryFilter("")}>
            Clear filter
          </button>
        )}
      </div>

      <ResourceTable
        data={rows}
        columns={columns}
        pagination={pagination}
        loading={loading}
        search={search}
        onSearchChange={setSearch}
        onPageChange={setPage}
        emptyMessage="No expenses in this period."
        onExport={() =>
          exportToCsv(
            rows as unknown as Record<string, unknown>[],
            [
              { key: "expenseDate", label: "Date" },
              { key: "title", label: "Spent on" },
              { key: "category", label: "Category" },
              { key: "paymentMode", label: "Paid by" },
              { key: "reference", label: "Reference" },
              { key: "amount", label: "Amount" },
              { key: "notes", label: "Notes" },
            ],
            `expenses-${range.from}-to-${range.to}.csv`
          )
        }
      />

      {modalOpen && (
        <div className="dash-modal-overlay">
          <div className="dash-modal max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">{editing ? "Edit expense" : "New expense"}</h3>
            <form onSubmit={save} className="dash-form-grid">
              <div className="col-span-full">
                <label className="dash-label">Spent on *</label>
                <input
                  className="dash-input"
                  required
                  placeholder="e.g. Diesel for the delivery van"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                />
              </div>
              <div>
                <label className="dash-label">Category</label>
                <select
                  className="dash-input"
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="dash-label">Amount (₹) *</label>
                <input
                  className="dash-input"
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={form.amount}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                />
              </div>
              <div>
                <label className="dash-label">Date</label>
                <input
                  className="dash-input"
                  type="date"
                  max={toDateInput()}
                  value={form.expenseDate}
                  onChange={(e) => setForm((f) => ({ ...f, expenseDate: e.target.value }))}
                />
              </div>
              <div>
                <label className="dash-label">Paid by</label>
                <select
                  className="dash-input"
                  value={form.paymentMode}
                  onChange={(e) => setForm((f) => ({ ...f, paymentMode: e.target.value }))}
                >
                  {PAYMENT_MODES.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-full">
                <label className="dash-label">Bill / reference number</label>
                <input
                  className="dash-input"
                  placeholder="Optional"
                  value={form.reference}
                  onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value }))}
                />
              </div>
              <div className="col-span-full">
                <label className="dash-label">Note</label>
                <input
                  className="dash-input"
                  placeholder="Optional"
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                />
              </div>
              <div className="flex gap-2 col-span-full justify-end">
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
        title="Delete expense"
        message="Remove this expense? Your profit for the period goes up by its amount."
        onCancel={() => setDeleteId(null)}
        onConfirm={async () => {
          if (!deleteId) return;
          setDeleting(true);
          try {
            await deleteApi(`/expenses/${deleteId}`);
            toast.success("Expense removed");
            setDeleteId(null);
            await load();
          } catch (err) {
            toast.error(getApiErrorMessage(err));
          } finally {
            setDeleting(false);
          }
        }}
        loading={deleting}
      />
    </DashboardShell>
  );
}
