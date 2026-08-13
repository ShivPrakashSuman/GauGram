"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchApi } from "@/lib/api";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { CategoryPieChart } from "@/components/dashboard/CategoryPieChart";
import { getSiteStats, type SiteStats } from "@/lib/services/cms";
import { formatDate, formatPrice } from "@/lib/utils";

interface DashboardStatsResponse {
  counts: {
    totalCustomers: number;
    totalProducts: number;
    totalOrders: number;
    totalFarmers: number;
    totalEmployees: number;
    totalMilkCollected: number;
    pendingOrders: number;
    lowStockProducts: number;
    todayRevenue: number;
    todayExpenses: number;
    todayMilkQty: number;
  };
  profitMonth: { revenue: number; expenses: number; profit: number; milkProcurement?: number };
  revenueTrends: { label: string; revenue: number }[];
  salesByCategory: { name: string; value: number }[];
  recentOrders: Array<{
    _id: string;
    orderNumber?: string;
    status?: string;
    total?: number;
    createdAt?: string;
    customer?: { name?: string };
    user?: { name?: string };
  }>;
  recentCustomers: Array<{ _id: string; name: string; phone?: string; createdAt?: string }>;
  recentMilk: Array<{
    _id: string;
    collectionNumber?: string;
    quantity?: number;
    farmer?: { name?: string };
    collectionDate?: string;
  }>;
}

function StatCard({ label, value, href }: { label: string; value: string | number; href?: string }) {
  const inner = (
    <div className="dash-card h-full hover:border-[#ff5917]/30 transition-colors">
      <p className="text-sm text-gray-400 mb-1">{label}</p>
      <p className="dash-stat-value text-xl md:text-2xl">{value}</p>
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

export function DashboardAnalytics() {
  const [data, setData] = useState<DashboardStatsResponse | null>(null);
  const [siteStats, setSiteStats] = useState<SiteStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchApi<DashboardStatsResponse>("/analytics/dashboard-stats")
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
    getSiteStats().then(setSiteStats).catch(() => setSiteStats(null));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="dash-skeleton h-24 rounded-lg" />
          ))}
        </div>
        <div className="dash-skeleton h-64 rounded-lg" />
      </div>
    );
  }

  if (!data) {
    return <p className="text-gray-400 text-center py-12">Unable to load dashboard analytics.</p>;
  }

  const c = data.counts;
  const pm = data.profitMonth;

  return (
    <div className="space-y-6 min-w-0">
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4">
        <StatCard label="Customers" value={c.totalCustomers} href="/dashboard/customers" />
        <StatCard label="Products" value={c.totalProducts} href="/dashboard/products" />
        <StatCard label="Orders" value={c.totalOrders} href="/dashboard/orders" />
        <StatCard label="Farmers" value={c.totalFarmers} href="/dashboard/farmers" />
        <StatCard label="Employees" value={c.totalEmployees} href="/dashboard/employees" />
        <StatCard
          label="Milk Collected (L)"
          value={(c.totalMilkCollected ?? 0).toFixed(1)}
          href="/dashboard/milk-collection"
        />
        <StatCard label="Pending Orders" value={c.pendingOrders} href="/dashboard/orders" />
        <StatCard label="Low Stock" value={c.lowStockProducts} href="/dashboard/products" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <div className="dash-card">
          <p className="text-gray-400 text-sm">Today Revenue</p>
          <p className="dash-stat-value">{formatPrice(c.todayRevenue)}</p>
        </div>
        <div className="dash-card">
          <p className="text-gray-400 text-sm">Today Expenses</p>
          <p className="dash-stat-value text-red-400">{formatPrice(c.todayExpenses)}</p>
        </div>
        <div className="dash-card">
          <p className="text-gray-400 text-sm">Today Milk (L)</p>
          <p className="dash-stat-value">{(c.todayMilkQty ?? 0).toFixed(1)}</p>
        </div>
        <div className="dash-card">
          <p className="text-gray-400 text-sm">Month Net Profit</p>
          <p className="dash-stat-value">{formatPrice(pm.profit)}</p>
        </div>
      </div>

      {siteStats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="dash-card">
            <p className="text-gray-400 text-sm">Website Views</p>
            <p className="dash-stat-value">{siteStats.views.toLocaleString("en-IN")}</p>
          </div>
          <div className="dash-card">
            <p className="text-gray-400 text-sm">Website Likes</p>
            <p className="dash-stat-value text-red-400">
              {siteStats.likes.toLocaleString("en-IN")}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 min-w-0">
        <RevenueChart data={data.revenueTrends} />
        <CategoryPieChart data={data.salesByCategory} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 min-w-0">
        <div className="dash-card min-w-0">
          <h3 className="text-sm font-medium text-gray-400 mb-3">Recent Orders</h3>
          {data.recentOrders.length === 0 ? (
            <p className="text-gray-500 text-sm">No orders yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {data.recentOrders.map((o) => (
                <li key={o._id} className="flex justify-between gap-2 border-b border-white/5 pb-2">
                  <Link href={`/dashboard/orders/${o._id}`} className="text-[#ff5917] truncate">
                    {o.orderNumber}
                  </Link>
                  <span className="text-gray-500 shrink-0">{o.status}</span>
                  <span className="shrink-0">{formatPrice(o.total ?? 0)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="dash-card min-w-0">
          <h3 className="text-sm font-medium text-gray-400 mb-3">Recent Customers</h3>
          {data.recentCustomers.length === 0 ? (
            <p className="text-gray-500 text-sm">No customers yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {data.recentCustomers.map((cust) => (
                <li key={cust._id}>
                  <Link href={`/dashboard/customers/${cust._id}`} className="text-[#ff5917]">
                    {cust.name}
                  </Link>
                  <span className="text-gray-500 block text-xs">{cust.phone}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="dash-card min-w-0">
          <h3 className="text-sm font-medium text-gray-400 mb-3">Recent Milk Collection</h3>
          {data.recentMilk.length === 0 ? (
            <p className="text-gray-500 text-sm">No collections yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {data.recentMilk.map((m) => (
                <li key={m._id} className="flex justify-between gap-2">
                  <span>{m.farmer?.name ?? m.collectionNumber}</span>
                  <span>{m.quantity} L</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
