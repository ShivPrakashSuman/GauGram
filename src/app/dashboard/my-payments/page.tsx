"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { fetchApi } from "@/lib/api";
import type { FarmerLedger } from "@/lib/dashboard/entities";
import { isFixedEntry, rateLabel } from "@/lib/dashboard/milk-columns";
import { formatDate, formatPrice } from "@/lib/utils";

export default function MyPaymentsPage() {
  const [data, setData] = useState<FarmerLedger | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        setData(await fetchApi<FarmerLedger>("/milk-collection/me/ledger"));
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <DashboardShell title="My Milk & Payments">
        <div className="dash-skeleton h-64 rounded-lg" />
      </DashboardShell>
    );
  }

  if (error || !data) {
    return (
      <DashboardShell title="My Milk & Payments">
        <p className="text-gray-400">Your records aren&apos;t available yet. Please contact your admin.</p>
      </DashboardShell>
    );
  }

  const s = data.summary;
  const current = data.currentMonth;
  // Only show the columns this farmer's own entries actually use.
  const hasFat = data.collections.some((c) => !isFixedEntry(c));
  const hasFixed = data.collections.some((c) => isFixedEntry(c));

  return (
    <DashboardShell title="My Milk & Payments">
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="dash-card">
            <p className="text-gray-400 text-xs">Previous months due</p>
            <p className="dash-stat-value text-amber-400">{formatPrice(s.previousDue)}</p>
          </div>
          <div className="dash-card">
            <p className="text-gray-400 text-xs">{current.label} — milk</p>
            <p className="dash-stat-value">{formatPrice(current.earned)}</p>
            <p className="text-[11px] text-gray-500 mt-1">{current.quantity.toFixed(1)} L given</p>
          </div>
          <div className="dash-card">
            <p className="text-gray-400 text-xs">{current.label} — received</p>
            <p className="dash-stat-value text-green-400">{formatPrice(current.paid)}</p>
            <p className="text-[11px] text-gray-500 mt-1">{formatPrice(current.due)} still due</p>
          </div>
          <div className="dash-card">
            <p className="text-gray-400 text-xs">Total outstanding</p>
            <p className="dash-stat-value">{formatPrice(s.pendingAmount)}</p>
            <p className="text-[11px] text-gray-500 mt-1">
              {formatPrice(s.totalAmount)} earned · {formatPrice(s.paidAmount)} received
            </p>
          </div>
        </div>

        <div className="dash-card">
          <h3 className="text-sm font-semibold mb-3">Month by month</h3>
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Qty (L)</th>
                  <th>Milk value</th>
                  <th>Received</th>
                  <th>Due</th>
                </tr>
              </thead>
              <tbody>
                {data.months.map((m) => (
                  <tr key={m.monthKey}>
                    <td className="whitespace-nowrap">{m.label}</td>
                    <td>{m.quantity.toFixed(1)}</td>
                    <td>{formatPrice(m.earned)}</td>
                    <td className="text-green-400">{formatPrice(m.paid)}</td>
                    <td className={m.due > 0 ? "text-amber-400" : ""}>{formatPrice(m.due)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="dash-card">
          <h3 className="text-sm font-semibold mb-3">Payments received</h3>
          {data.payments.length === 0 ? (
            <p className="text-gray-500 text-sm">Nothing recorded yet.</p>
          ) : (
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Settled</th>
                  </tr>
                </thead>
                <tbody>
                  {data.payments.map((p) => (
                    <tr key={p._id}>
                      <td className="whitespace-nowrap">{formatDate(p.paidAt)}</td>
                      <td className="font-medium">{formatPrice(p.amount)}</td>
                      <td className="capitalize">{p.method ?? "cash"}</td>
                      <td className="text-gray-400">
                        {(p.allocations ?? [])
                          .map(
                            (a) =>
                              `${data.months.find((m) => m.monthKey === a.monthKey)?.label ?? a.monthKey} ${formatPrice(a.amount)}`
                          )
                          .join(", ") || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="dash-card">
          <h3 className="text-sm font-semibold mb-3">Collection records</h3>
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Session</th>
                  {hasFat && hasFixed && <th>Type</th>}
                  <th>Qty (L)</th>
                  {hasFat && <th>FAT %</th>}
                  {hasFat && <th>SNF</th>}
                  <th>Rate</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.collections.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-4 text-center text-gray-400">
                      No milk records yet.
                    </td>
                  </tr>
                ) : (
                  data.collections.map((c) => (
                    <tr key={c._id}>
                      <td className="whitespace-nowrap">{formatDate(c.collectionDate!)}</td>
                      <td className="capitalize">{c.session ?? "—"}</td>
                      {hasFat && hasFixed && <td>{isFixedEntry(c) ? "Fixed" : "FAT/SNF"}</td>}
                      <td>{(c.quantity ?? 0).toFixed(1)}</td>
                      {hasFat && <td>{isFixedEntry(c) ? "—" : (c.fatPercentage ?? "—")}</td>}
                      {hasFat && <td>{isFixedEntry(c) ? "—" : (c.snf ?? "—")}</td>}
                      <td>{rateLabel(c)}</td>
                      <td>{c.totalAmount ? formatPrice(c.totalAmount) : "—"}</td>
                      <td>
                        {c.isPaid ? (
                          <span className="text-green-400">Paid</span>
                        ) : (
                          <span className="text-amber-400">Pending</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
