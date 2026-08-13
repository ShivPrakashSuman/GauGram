"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { fetchApi } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/utils";

interface Collection {
  _id: string;
  collectionNumber?: string;
  collectionDate: string;
  quantity: number;
  fatPercentage?: number;
  ratePerLiter?: number;
  totalAmount: number;
  isPaid?: boolean;
}
interface Ledger {
  farmer?: { name?: string; balance?: number };
  collections: Collection[];
  summary: {
    totalQty?: number;
    totalAmount?: number;
    avgFat?: number;
    paidAmount?: number;
    pendingAmount?: number;
  };
}

export default function MyPaymentsPage() {
  const [data, setData] = useState<Ledger | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        setData(await fetchApi<Ledger>("/milk-collection/me/ledger"));
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const s = data?.summary ?? {};

  return (
    <DashboardShell title="My Milk & Payments">
      {loading ? (
        <p className="text-gray-400">Loading…</p>
      ) : error || !data ? (
        <p className="text-gray-400">Your records aren&apos;t available yet. Please contact your admin.</p>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="dash-card">
              <p className="text-gray-400 text-xs">Total milk given</p>
              <p className="dash-stat-value">{(s.totalQty ?? 0).toFixed(1)} L</p>
            </div>
            <div className="dash-card">
              <p className="text-gray-400 text-xs">Total value</p>
              <p className="dash-stat-value">{formatPrice(s.totalAmount ?? 0)}</p>
            </div>
            <div className="dash-card">
              <p className="text-gray-400 text-xs">Paid</p>
              <p className="dash-stat-value text-green-400">{formatPrice(s.paidAmount ?? 0)}</p>
            </div>
            <div className="dash-card">
              <p className="text-gray-400 text-xs">Pending</p>
              <p className="dash-stat-value text-red-400">{formatPrice(s.pendingAmount ?? 0)}</p>
            </div>
          </div>

          <div className="dash-card">
            <h3 className="text-sm font-semibold mb-3">Collection records</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-gray-400 text-left border-b border-white/10">
                    <th className="py-2">Date</th>
                    <th>Qty (L)</th>
                    <th>FAT %</th>
                    <th>Rate</th>
                    <th className="text-right">Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.collections.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-4 text-center text-gray-400">
                        No milk records yet.
                      </td>
                    </tr>
                  ) : (
                    data.collections.map((c) => (
                      <tr key={c._id} className="border-b border-white/5">
                        <td className="py-2">{formatDate(c.collectionDate)}</td>
                        <td>{c.quantity?.toFixed?.(1) ?? c.quantity}</td>
                        <td>{c.fatPercentage ?? "—"}</td>
                        <td>{formatPrice(c.ratePerLiter ?? 0)}</td>
                        <td className="text-right">{formatPrice(c.totalAmount ?? 0)}</td>
                        <td>
                          {c.isPaid ? (
                            <span className="text-green-400">Paid</span>
                          ) : (
                            <span className="text-red-400">Pending</span>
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
      )}
    </DashboardShell>
  );
}
