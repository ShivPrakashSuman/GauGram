"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { fetchApi } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/utils";

interface LedgerRow {
  _id: string;
  name: string;
  phone?: string;
  city?: string;
  billed: number;
  paid: number;
  outstanding: number;
  currentDue: number;
  previousDue: number;
  entries: number;
  lastDeliveryAt?: string | null;
  lastPaidAt?: string | null;
}

interface LedgerResponse {
  customers: LedgerRow[];
  totals: {
    billed: number;
    paid: number;
    outstanding: number;
    currentDue: number;
    previousDue: number;
    customersWithDue: number;
  };
}

export default function CustomerLedgerPage() {
  const [data, setData] = useState<LedgerResponse | null>(null);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [onlyDue, setOnlyDue] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (debounced) params.search = debounced;
      if (onlyDue) params.due = "true";
      setData(await fetchApi<LedgerResponse>("/customer-ledger", params));
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [debounced, onlyDue]);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = data?.customers ?? [];
  const totals = data?.totals;

  return (
    <DashboardShell title="Customer Khata">
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          <div className="dash-card">
            <p className="text-gray-400 text-sm mb-1">Outstanding</p>
            <p className="dash-stat-value">{formatPrice(totals?.outstanding ?? 0)}</p>
            <p className="text-[11px] text-gray-500 mt-1">
              {totals?.customersWithDue ?? 0} customers owe something
            </p>
          </div>
          <div className="dash-card">
            <p className="text-gray-400 text-sm mb-1">Previous months</p>
            <p className="dash-stat-value text-amber-400">{formatPrice(totals?.previousDue ?? 0)}</p>
            <p className="text-[11px] text-gray-500 mt-1">carried in, chase these first</p>
          </div>
          <div className="dash-card">
            <p className="text-gray-400 text-sm mb-1">This month</p>
            <p className="dash-stat-value">{formatPrice(totals?.currentDue ?? 0)}</p>
          </div>
          <div className="dash-card">
            <p className="text-gray-400 text-sm mb-1">Received (all time)</p>
            <p className="dash-stat-value">{formatPrice(totals?.paid ?? 0)}</p>
            <p className="text-[11px] text-gray-500 mt-1">
              of {formatPrice(totals?.billed ?? 0)} billed
            </p>
          </div>
        </div>

        <div className="dash-card">
          <div className="flex flex-wrap gap-2 mb-3">
            <input
              className="dash-input flex-1 min-w-[180px]"
              placeholder="Search name or phone…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button
              type="button"
              className={onlyDue ? "dash-btn-primary" : "dash-btn-ghost"}
              onClick={() => setOnlyDue((v) => !v)}
            >
              {onlyDue ? "Showing dues only" : "Show dues only"}
            </button>
          </div>

          {loading ? (
            <p className="text-gray-400 py-6 text-center">Loading…</p>
          ) : rows.length === 0 ? (
            <p className="text-gray-400 py-6 text-center">
              No customers yet. Add one under Customers, then open them here to start a khata.
            </p>
          ) : (
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Phone</th>
                    <th>Entries</th>
                    <th>Previous dues</th>
                    <th>This month</th>
                    <th>Outstanding</th>
                    <th>Last entry</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r._id}>
                      <td>
                        <Link href={`/dashboard/customer-ledger/${r._id}`} className="text-[#ff5917]">
                          {r.name}
                        </Link>
                      </td>
                      <td>{r.phone}</td>
                      <td>{r.entries}</td>
                      <td className={r.previousDue > 0 ? "text-amber-400" : "text-gray-500"}>
                        {formatPrice(r.previousDue)}
                      </td>
                      <td>{formatPrice(r.currentDue)}</td>
                      <td>
                        <span className={r.outstanding > 0 ? "dash-badge dash-badge-warning" : "dash-badge dash-badge-success"}>
                          {formatPrice(r.outstanding)}
                        </span>
                      </td>
                      <td>{r.lastDeliveryAt ? formatDate(r.lastDeliveryAt) : "—"}</td>
                      <td>
                        <Link
                          href={`/dashboard/customer-ledger/${r._id}`}
                          className="dash-btn-ghost text-xs whitespace-nowrap"
                        >
                          Open khata
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
