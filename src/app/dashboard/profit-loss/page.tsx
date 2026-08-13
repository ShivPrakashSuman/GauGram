"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { CategoryPieChart } from "@/components/dashboard/CategoryPieChart";
import { fetchApi } from "@/lib/api";
import { formatPrice } from "@/lib/utils";

interface ProfitLossData {
  revenue: number;
  expenses: number;
  milkProcurement?: number;
  profit: number;
  orderCount?: number;
}

interface TrendRow {
  _id: string;
  revenue: number;
}

export default function ProfitLossPage() {
  const [data, setData] = useState<ProfitLossData | null>(null);
  const [trends, setTrends] = useState<{ label: string; revenue: number }[]>([]);
  const [categories, setCategories] = useState<{ name: string; value: number }[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (from) params.from = from;
      if (to) params.to = to;

      const [pl, tr, stats] = await Promise.all([
        fetchApi<ProfitLossData>("/analytics/profit-loss", params),
        fetchApi<TrendRow[]>("/analytics/revenue/trends", params),
        fetchApi<{ salesByCategory: { name: string; value: number }[] }>(
          "/analytics/dashboard-stats"
        ).catch(() => ({ salesByCategory: [] })),
      ]);
      setData(pl);
      setTrends((tr || []).map((r) => ({ label: r._id, revenue: r.revenue })));
      setCategories(stats.salesByCategory ?? []);
    } catch {
      setData(null);
      setTrends([]);
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    setFrom(start.toISOString().slice(0, 10));
    setTo(now.toISOString().slice(0, 10));
  }, []);

  useEffect(() => {
    if (from && to) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to]);

  const operatingOnly = data ? data.expenses - (data.milkProcurement ?? 0) : 0;

  return (
    <DashboardShell title="Profit & Loss">
      <div className="dash-card mb-4 flex flex-col sm:flex-row flex-wrap gap-3 items-end">
        <div>
          <label className="dash-label">From</label>
          <input type="date" className="dash-input" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="dash-label">To</label>
          <input type="date" className="dash-input" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <button type="button" className="dash-btn-primary" onClick={() => void load()} disabled={loading}>
          Apply Filter
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="dash-skeleton h-24 rounded-lg" />
            ))}
          </div>
          <div className="dash-skeleton h-64 rounded-lg" />
        </div>
      ) : !data ? (
        <p className="text-gray-400 text-center py-12">No data for the selected period.</p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6 min-w-0">
            <div className="dash-card">
              <p className="text-gray-400 text-sm">Revenue</p>
              <p className="dash-stat-value text-green-400">{formatPrice(data.revenue)}</p>
              {data.orderCount !== undefined && (
                <p className="text-gray-500 text-xs mt-1">{data.orderCount} paid orders</p>
              )}
            </div>
            <div className="dash-card">
              <p className="text-gray-400 text-sm">Operating Expenses</p>
              <p className="dash-stat-value text-red-400">{formatPrice(operatingOnly)}</p>
            </div>
            <div className="dash-card">
              <p className="text-gray-400 text-sm">Milk Procurement</p>
              <p className="dash-stat-value text-red-400">{formatPrice(data.milkProcurement ?? 0)}</p>
            </div>
            <div className="dash-card">
              <p className="text-gray-400 text-sm">Net Profit</p>
              <p className={`dash-stat-value ${data.profit >= 0 ? "text-green-400" : "text-red-400"}`}>
                {formatPrice(data.profit)}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 min-w-0 overflow-hidden">
            <RevenueChart data={trends} />
            <CategoryPieChart data={categories} />
          </div>
        </>
      )}
    </DashboardShell>
  );
}
