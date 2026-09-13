"use client";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ResourceTable } from "@/components/dashboard/ResourceTable";
import { LedgerPaymentDialog } from "@/components/dashboard/LedgerPaymentDialog";
import { deleteApi, fetchApi, postApi } from "@/lib/api";
import type { FarmerLedger, FarmerMonth } from "@/lib/dashboard/entities";
import { milkCollectionColumns } from "@/lib/dashboard/milk-columns";
import { formatDate, formatPrice, getApiErrorMessage } from "@/lib/utils";

function StatCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "amber" | "green" | "plain";
}) {
  return (
    <div className="dash-card">
      <p className="text-xs text-gray-500">{label}</p>
      <p
        className={`text-xl font-semibold ${
          tone === "amber" ? "text-amber-400" : tone === "green" ? "text-green-400" : ""
        }`}
      >
        {value}
      </p>
      {hint && <p className="text-[11px] text-gray-500 mt-1">{hint}</p>}
    </div>
  );
}

export default function FarmerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [ledger, setLedger] = useState<FarmerLedger | null>(null);
  const [loading, setLoading] = useState(true);
  const [payOpen, setPayOpen] = useState(false);
  const [busyMonth, setBusyMonth] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setLedger(await fetchApi<FarmerLedger>(`/milk-collection/farmer/${id}/ledger`));
    } catch {
      setLedger(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const collections = useMemo(() => ledger?.collections ?? [], [ledger]);
  const columns = useMemo(() => milkCollectionColumns(collections, { showNumber: true }), [collections]);

  async function settleMonth(month: FarmerMonth) {
    setBusyMonth(month.monthKey);
    try {
      await postApi("/milk-collection/mark-month-paid", { farmerId: id, monthKey: month.monthKey });
      toast.success(`${month.label} settled`);
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusyMonth(null);
    }
  }

  async function removePayment(paymentId: string) {
    if (!confirm("Remove this payment? The amount goes back into the farmer's dues.")) return;
    try {
      await deleteApi(`/farmer-payments/${paymentId}`);
      toast.success("Payment removed");
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  if (loading && !ledger) {
    return (
      <DashboardShell title="Farmer">
        <div className="dash-skeleton h-64 rounded-lg" />
      </DashboardShell>
    );
  }

  if (!ledger?.farmer) {
    return (
      <DashboardShell title="Farmer">
        <p className="text-gray-400">Farmer not found.</p>
      </DashboardShell>
    );
  }

  const f = ledger.farmer;
  const s = ledger.summary;
  const current = ledger.currentMonth;

  return (
    <DashboardShell title={f.name}>
      <div className="flex flex-wrap gap-3 mb-4 items-center">
        <Link href="/dashboard/farmers" className="text-sm text-gray-400 hover:text-[#ff5917]">
          ← Farmers
        </Link>
        <Link href={`/dashboard/farmers/${id}/edit`} className="dash-btn-ghost text-sm">
          Edit
        </Link>
        <button type="button" className="dash-btn-primary text-sm ml-auto" onClick={() => setPayOpen(true)}>
          Record payment
        </button>
      </div>

      {/* Contact details, so it is obvious from here whether an email is on
          file — a farmer registered by phone alone simply has none yet. */}
      <div className="grid gap-4 sm:grid-cols-4 mb-4">
        <StatCard label="Phone" value={f.phone || "—"} />
        <StatCard label="Email" value={f.email || "Not added"} />
        <StatCard label="Farmer code" value={f.farmerCode || "—"} />
        <StatCard label="Village" value={f.village || "—"} />
      </div>

      {/* The money question, in the order the farmer asks it. */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <StatCard
          label="Previous months due"
          value={formatPrice(s.previousDue)}
          hint={ledger.previousMonth.label + " and older"}
          tone={s.previousDue > 0 ? "amber" : "plain"}
        />
        <StatCard
          label={`${current.label} — milk`}
          value={formatPrice(current.earned)}
          hint={`${current.quantity.toFixed(1)} L in ${current.entries} entries`}
        />
        <StatCard
          label={`${current.label} — paid`}
          value={formatPrice(current.paid)}
          hint={`${formatPrice(current.due)} still due this month`}
          tone="green"
        />
        <StatCard
          label="Total outstanding"
          value={formatPrice(s.pendingAmount)}
          hint={`${formatPrice(s.totalAmount)} earned · ${formatPrice(s.paidAmount)} paid, all time`}
        />
      </div>

      {/* Month by month — the view read out at settlement time. */}
      <div className="dash-card mb-6">
        <h3 className="text-sm font-medium text-gray-400 mb-3">Month by month</h3>
        {ledger.months.length === 0 ? (
          <p className="text-gray-500 text-sm">Nothing recorded yet.</p>
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Entries</th>
                  <th>Qty (L)</th>
                  <th>Milk value</th>
                  <th>Paid</th>
                  <th>Due</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {ledger.months.map((m) => (
                  <tr key={m.monthKey}>
                    <td className="whitespace-nowrap">{m.label}</td>
                    <td>{m.entries}</td>
                    <td>{m.quantity.toFixed(1)}</td>
                    <td>{formatPrice(m.earned)}</td>
                    <td className="text-green-400">{formatPrice(m.paid)}</td>
                    <td className={m.due > 0 ? "text-amber-400" : ""}>{formatPrice(m.due)}</td>
                    <td>
                      <span
                        className={
                          m.status === "paid"
                            ? "dash-badge dash-badge-success"
                            : m.status === "partial"
                              ? "dash-badge dash-badge-warning"
                              : "dash-badge"
                        }
                      >
                        {m.status}
                      </span>
                    </td>
                    <td>
                      {m.due > 0 && (
                        <button
                          type="button"
                          className="dash-btn-ghost text-xs"
                          disabled={busyMonth === m.monthKey}
                          onClick={() => settleMonth(m)}
                        >
                          {busyMonth === m.monthKey ? "Settling…" : `Settle ${formatPrice(m.due)}`}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Every rupee handed over, and which month it went against. */}
      <div className="dash-card mb-6">
        <h3 className="text-sm font-medium text-gray-400 mb-3">Payments</h3>
        {ledger.payments.length === 0 ? (
          <p className="text-gray-500 text-sm">No payments recorded yet.</p>
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Settled</th>
                  <th>Note</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {ledger.payments.map((p) => (
                  <tr key={p._id}>
                    <td className="whitespace-nowrap">{formatDate(p.paidAt)}</td>
                    <td className="font-medium">{formatPrice(p.amount)}</td>
                    <td className="capitalize">{p.method ?? "cash"}</td>
                    <td className="text-gray-400">
                      {(p.allocations ?? []).length
                        ? p.allocations!
                            .map(
                              (a) =>
                                `${ledger.months.find((m) => m.monthKey === a.monthKey)?.label ?? a.monthKey} ${formatPrice(a.amount)}`
                            )
                            .join(", ")
                        : "—"}
                    </td>
                    <td className="text-gray-400">{p.notes || "—"}</td>
                    <td>
                      <button
                        type="button"
                        className="dash-btn-danger text-xs"
                        onClick={() => removePayment(p._id)}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <h3 className="font-semibold mb-3">
        Milk collection history
        <span className="text-gray-500 text-sm font-normal">
          {" "}
          · {current.label}: {current.quantity.toFixed(1)} L worth {formatPrice(current.earned)}
        </span>
      </h3>
      <ResourceTable data={collections} columns={columns} emptyMessage="No collections yet." />

      {payOpen && (
        <LedgerPaymentDialog
          name={f.name}
          direction="pay"
          months={ledger.months}
          currentMonthKey={current.monthKey}
          endpoint="/farmer-payments"
          body={{ farmer: f._id }}
          onClose={() => setPayOpen(false)}
          onSaved={load}
        />
      )}
    </DashboardShell>
  );
}
