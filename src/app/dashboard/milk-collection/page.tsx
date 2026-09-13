"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ResourceTable } from "@/components/dashboard/ResourceTable";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { deleteApi, fetchApi, postApi, putApi } from "@/lib/api";
import { fetchDashboardList } from "@/lib/dashboard/api";
import type { DashboardFarmer, MilkCollectionRow } from "@/lib/dashboard/entities";
import { milkCollectionColumns } from "@/lib/dashboard/milk-columns";
import { formatPrice, getApiErrorMessage, toDateInput } from "@/lib/utils";
import { calculateMilkPreview } from "@/lib/milk-pricing";
import { toast } from "sonner";
import { fetchPaginatedApi } from "@/lib/api";

const emptyForm = {
  farmer: "",
  pricingType: "fat_snf" as "fat_snf" | "fixed",
  fatPercentage: 4,
  snf: 8.5,
  quantity: 0,
  // Blank means "use the standard FAT-tier rate". It used to default to 45,
  // which reads like a per-litre price but is multiplied by the FAT percentage —
  // a 4% entry was priced four times over.
  ratePerLiter: 0,
  fixedPricePerLiter: 0,
  session: "morning",
  collectionDate: toDateInput(),
  notes: "",
};

export default function MilkCollectionPage() {
  const [rows, setRows] = useState<MilkCollectionRow[]>([]);
  const [farmers, setFarmers] = useState<DashboardFarmer[]>([]);
  const [pagination, setPagination] = useState<{
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  }>();
  const [analytics, setAnalytics] = useState<{ totalQty?: number; totalAmount?: number }>({});
  const [page, setPage] = useState(1);
  const [farmerFilter, setFarmerFilter] = useState("");
  const now = new Date();
  const [monthFilter, setMonthFilter] = useState(String(now.getMonth() + 1));
  const [yearFilter, setYearFilter] = useState(String(now.getFullYear()));
  const [monthlySummary, setMonthlySummary] = useState<
    Array<{
      farmer?: { _id?: string; name?: string };
      totalQuantity?: number;
      totalAmount?: number;
      paidAmount?: number;
      unpaidAmount?: number;
      isMonthPaid?: boolean;
      monthKey?: string;
    }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [markingPaid, setMarkingPaid] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MilkCollectionRow | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page, limit: 20, month: monthFilter, year: yearFilter };
      if (farmerFilter) params.farmer = farmerFilter;
      const [list, report, summary] = await Promise.all([
        fetchDashboardList<MilkCollectionRow>("/milk-collection", params),
        fetchApi<Array<{ totalQuantity?: number; totalAmount?: number }>>(
          "/milk-collection/reports/daily"
        ).catch(() => []),
        fetchApi<typeof monthlySummary>("/milk-collection/reports/monthly-summary", {
          month: monthFilter,
          year: yearFilter,
          ...(farmerFilter ? { farmer: farmerFilter } : {}),
        }).catch(() => []),
      ]);
      setMonthlySummary(Array.isArray(summary) ? summary : []);
      setRows(list.items);
      setPagination(list.pagination);
      const dayTotal = Array.isArray(report)
        ? report.reduce<{ totalQty: number; totalAmount: number }>(
            (s, r) => ({
              totalQty: s.totalQty + (r.totalQuantity ?? 0),
              totalAmount: s.totalAmount + (r.totalAmount ?? 0),
            }),
            { totalQty: 0, totalAmount: 0 }
          )
        : { totalQty: 0, totalAmount: 0 };
      setAnalytics(dayTotal);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [page, farmerFilter, monthFilter, yearFilter]);

  async function markMonthPaid() {
    if (!farmerFilter) {
      toast.error("Select a farmer to mark month as paid");
      return;
    }
    const monthKey = `${yearFilter}-${String(monthFilter).padStart(2, "0")}`;
    setMarkingPaid(true);
    try {
      // Records a real payment for whatever is still open, so the farmer's khata
      // shows how the month was cleared rather than just flipping flags.
      await postApi("/milk-collection/mark-month-paid", { farmerId: farmerFilter, monthKey });
      toast.success("Month settled");
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setMarkingPaid(false);
    }
  }

  function exportCsv() {
    const header = "Date,Farmer,Type,Qty,Fat,SNF,Rate,Amount,Paid\n";
    const lines = rows.map((r) => {
      const farmerName =
        typeof r.farmer === "object" && r.farmer?.name ? r.farmer.name : "";
      const fixed = r.pricingType === "fixed";
      // Blank rather than 0 for a column this entry's pricing never fills in.
      return [
        r.collectionDate,
        farmerName,
        fixed ? "fixed" : "fat_snf",
        r.quantity,
        fixed ? "" : (r.fatPercentage ?? ""),
        fixed ? "" : (r.snf ?? ""),
        r.ratePerLiter ?? "",
        r.totalAmount,
        r.isPaid ? "yes" : "no",
      ].join(",");
    });
    const blob = new Blob([header + lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `milk-${yearFilter}-${monthFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    fetchPaginatedApi<DashboardFarmer>("/farmers", { limit: 100 })
      .then((r) => setFarmers(r.items))
      .catch(() => setFarmers([]));
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(row: MilkCollectionRow) {
    const farmerId =
      typeof row.farmer === "object" && row.farmer?._id
        ? row.farmer._id
        : typeof row.farmer === "string"
          ? row.farmer
          : "";
    setEditing(row);
    setForm({
      farmer: farmerId,
      pricingType: row.pricingType === "fixed" ? "fixed" : "fat_snf",
      fatPercentage: row.fatPercentage ?? 4,
      snf: row.snf ?? 8.5,
      quantity: row.quantity ?? 0,
      ratePerLiter: row.ratePerLiter ?? 45,
      fixedPricePerLiter: row.ratePerLiter ?? 0,
      session: row.session ?? "morning",
      collectionDate: row.collectionDate
        ? toDateInput(new Date(row.collectionDate))
        : emptyForm.collectionDate,
      notes: row.notes ?? "",
    });
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const payload = {
      farmer: form.farmer,
      pricingType: form.pricingType,
      quantity: Number(form.quantity),
      snf: Number(form.snf),
      collectionDate: form.collectionDate,
      session: form.session,
      notes: form.notes,
      ...(form.pricingType === "fixed"
        ? { fixedPricePerLiter: Number(form.fixedPricePerLiter), fatPercentage: 0 }
        : {
            fatPercentage: Number(form.fatPercentage),
            ratePerLiter: Number(form.ratePerLiter) || undefined,
          }),
    };
    try {
      if (editing) await putApi(`/milk-collection/${editing._id}`, payload);
      else await postApi("/milk-collection", payload);
      toast.success(editing ? "Collection updated" : "Collection recorded");
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const preview = useMemo(
    () =>
      calculateMilkPreview({
        pricingType: form.pricingType,
        quantity: form.quantity,
        fatPercentage: form.fatPercentage,
        snf: form.snf,
        ratePerLiter: form.ratePerLiter,
        fixedPricePerLiter: form.fixedPricePerLiter,
      }),
    [form]
  );

  // Columns follow the entries on screen: a fixed-price month drops the FAT and
  // SNF columns it never fills in, a mixed month shows both and labels each row.
  const columns = useMemo<ColumnDef<MilkCollectionRow, unknown>[]>(
    () =>
      milkCollectionColumns(rows, {
        showNumber: true,
        showFarmer: true,
        actions: {
          id: "actions",
          header: "",
          cell: ({ row }) => (
            <div className="flex gap-2">
              {!row.original.isPaid && (
                <>
                  <button type="button" className="dash-btn-ghost text-xs" onClick={() => openEdit(row.original)}>
                    Edit
                  </button>
                  <button type="button" className="dash-btn-danger text-xs" onClick={() => setDeleteId(row.original._id)}>
                    Delete
                  </button>
                </>
              )}
            </div>
          ),
        },
      }),
    [rows]
  );

  return (
    <DashboardShell title="Milk Collection">
      <div className="grid gap-4 sm:grid-cols-3 mb-4">
        <div className="dash-card">
          <p className="text-xs text-gray-500">Today qty (L)</p>
          <p className="text-2xl font-semibold">{analytics.totalQty?.toFixed(1) ?? "0"}</p>
        </div>
        <div className="dash-card">
          <p className="text-xs text-gray-500">Today amount</p>
          <p className="text-2xl font-semibold">{formatPrice(analytics.totalAmount ?? 0)}</p>
        </div>
        <div className="dash-card flex items-end">
          <button type="button" className="dash-btn-primary w-full" onClick={openCreate}>
            + Record collection
          </button>
        </div>
      </div>
      <div className="flex flex-wrap gap-3 mb-4 items-end">
        <select className="dash-input w-auto max-w-xs" value={farmerFilter} onChange={(e) => setFarmerFilter(e.target.value)}>
          <option value="">All farmers</option>
          {farmers.map((f) => (
            <option key={f._id} value={f._id}>
              {f.name}
            </option>
          ))}
        </select>
        <select className="dash-input w-auto" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)}>
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i + 1} value={String(i + 1)}>
              {new Date(2000, i).toLocaleString("en", { month: "long" })}
            </option>
          ))}
        </select>
        <input
          className="dash-input w-24"
          type="number"
          min={2020}
          max={2100}
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
        />
        <button type="button" className="dash-btn-ghost" onClick={exportCsv}>
          Export CSV
        </button>
        {farmerFilter && (
          <button type="button" className="dash-btn-primary" disabled={markingPaid} onClick={markMonthPaid}>
            {markingPaid ? "Marking…" : "Mark month paid"}
          </button>
        )}
      </div>
      {monthlySummary.length > 0 && (
        <div className="dash-card mb-4 overflow-x-auto">
          <h3 className="text-sm font-medium mb-3">Monthly summary</h3>
          <table className="dash-table w-full text-sm">
            <thead>
              <tr>
                <th>Farmer</th>
                <th>Qty (L)</th>
                <th>Total</th>
                <th>Unpaid</th>
                <th>Month status</th>
              </tr>
            </thead>
            <tbody>
              {monthlySummary.map((s, i) => (
                <tr key={i}>
                  <td>{s.farmer?.name || "—"}</td>
                  <td>{s.totalQuantity?.toFixed(1) ?? "0"}</td>
                  <td>{formatPrice(s.totalAmount ?? 0)}</td>
                  <td>{formatPrice(s.unpaidAmount ?? 0)}</td>
                  <td>{s.isMonthPaid ? "Paid" : "Open"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ResourceTable
        data={rows}
        columns={columns}
        pagination={pagination}
        loading={loading}
        onPageChange={setPage}
        emptyMessage="No milk collections recorded."
      />
      {modalOpen && (
        <div className="dash-modal-overlay">
          <div className="dash-modal max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">{editing ? "Edit collection" : "New collection"}</h3>
            <form onSubmit={save} className="dash-form-grid">
              <div className="col-span-full">
                <label className="dash-label">Pricing type</label>
                <select
                  className="dash-input"
                  value={form.pricingType}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      pricingType: e.target.value as "fat_snf" | "fixed",
                    }))
                  }
                >
                  <option value="fat_snf">FAT / SNF based</option>
                  <option value="fixed">Fixed price per liter</option>
                </select>
              </div>
              <div className="col-span-full">
                <label className="dash-label">Farmer *</label>
                <select
                  className="dash-input"
                  required
                  value={form.farmer}
                  onChange={(e) => setForm((f) => ({ ...f, farmer: e.target.value }))}
                >
                  <option value="">Select farmer</option>
                  {farmers.map((f) => (
                    <option key={f._id} value={f._id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="dash-label">Quantity (L) *</label>
                <input
                  className="dash-input"
                  type="number"
                  step="0.1"
                  required
                  value={form.quantity}
                  onChange={(e) => setForm((f) => ({ ...f, quantity: Number(e.target.value) }))}
                />
              </div>
              {form.pricingType === "fat_snf" ? (
                <>
                  <div>
                    <label className="dash-label">Fat % *</label>
                    <input
                      className="dash-input"
                      type="number"
                      step="0.1"
                      required
                      value={form.fatPercentage}
                      onChange={(e) => setForm((f) => ({ ...f, fatPercentage: Number(e.target.value) }))}
                    />
                  </div>
                  <div>
                    <label className="dash-label">SNF</label>
                    <input
                      className="dash-input"
                      type="number"
                      step="0.1"
                      value={form.snf}
                      onChange={(e) => setForm((f) => ({ ...f, snf: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="col-span-full">
                    <label className="dash-label">Rate per FAT point (₹)</label>
                    <input
                      className="dash-input"
                      type="number"
                      min={0}
                      step="0.1"
                      value={form.ratePerLiter}
                      onChange={(e) => setForm((f) => ({ ...f, ratePerLiter: Number(e.target.value) }))}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Amount = litres × FAT % × this rate. Leave 0 to use the standard rate for that
                      FAT level.
                    </p>
                  </div>
                </>
              ) : (
                <div className="col-span-full">
                  <label className="dash-label">Fixed price per liter (₹) *</label>
                  <input
                    className="dash-input"
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={form.fixedPricePerLiter}
                    onChange={(e) => setForm((f) => ({ ...f, fixedPricePerLiter: Number(e.target.value) }))}
                  />
                </div>
              )}
              <div>
                <label className="dash-label">Session</label>
                <select className="dash-input" value={form.session} onChange={(e) => setForm((f) => ({ ...f, session: e.target.value }))}>
                  <option value="morning">Morning</option>
                  <option value="evening">Evening</option>
                </select>
              </div>
              <div>
                <label className="dash-label">Date</label>
                <input
                  className="dash-input"
                  type="date"
                  value={form.collectionDate}
                  onChange={(e) => setForm((f) => ({ ...f, collectionDate: e.target.value }))}
                />
              </div>
              <div className="col-span-full dash-card bg-[#ff5917]/10 border-[#ff5917]/30 p-4">
                <p className="text-xs text-gray-400 mb-1">Live calculation</p>
                <p className="text-sm font-mono text-gray-300">{preview.formula}</p>
                <p className="text-2xl font-semibold text-[#ff5917] mt-2">
                  {formatPrice(preview.totalAmount)}
                </p>
                {preview.snfBonus > 0 && (
                  <p className="text-xs text-gray-500 mt-1">Includes SNF bonus: {formatPrice(preview.snfBonus)}</p>
                )}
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
        title="Delete collection"
        message="Remove this milk collection record?"
        onCancel={() => setDeleteId(null)}
        onConfirm={async () => {
          if (!deleteId) return;
          setDeleting(true);
          try {
            await deleteApi(`/milk-collection/${deleteId}`);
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
