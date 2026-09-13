"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { fetchApi } from "@/lib/api";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { CategoryPieChart } from "@/components/dashboard/CategoryPieChart";
import { getSiteStats, type SiteStats } from "@/lib/services/cms";
import { formatDate, formatPrice } from "@/lib/utils";

interface Money {
  revenue: number;
  orders: number;
  expenses: number;
  milkProcurement: number;
  milkLitres: number;
  profit: number;
  margin: number;
}

interface DashboardStatsResponse {
  canSeeMoney: boolean;
  counts: {
    totalCustomers: number;
    totalProducts: number;
    totalOrders: number;
    totalFarmers: number;
    totalEmployees: number;
    totalMilkCollected: number;
    pendingOrders: number;
    unpaidOrders: number;
    lowStockProducts: number;
    outOfStockProducts: number;
  };
  today: Money;
  month?: Money;
  previousMonth?: Money;
  receivables?: { total: number; customers: number };
  payables?: { total: number; farmers: number };
  lowStockItems: { _id: string; name: string; stockQty?: number; unit?: string; lowStockAlert?: number }[];
  revenueTrends: {
    label: string;
    monthLabel?: string;
    revenue: number;
    orders?: number;
  }[];
  salesByCategory: { name: string; value: number }[];
  recentOrders: Array<{
    _id: string;
    orderNumber?: string;
    status?: string;
    paymentStatus?: string;
    channel?: string;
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
    totalAmount?: number;
    farmer?: { name?: string };
    collectionDate?: string;
  }>;
  generatedAt: string;
  monthLabel: string;
}

const QUICK_ACTIONS = [
  { href: "/dashboard/pos", label: "New sale" },
  { href: "/dashboard/milk-collection", label: "Record milk" },
  { href: "/dashboard/expenses", label: "Add expense" },
  { href: "/dashboard/customer-ledger", label: "Customer khata" },
  { href: "/dashboard/farmers", label: "Pay a farmer" },
];

function Stat({
  label,
  value,
  hint,
  tone,
  href,
}: {
  label: string;
  value: string | number;
  hint?: React.ReactNode;
  tone?: "green" | "red" | "amber";
  href?: string;
}) {
  const inner = (
    <div className="dash-card h-full hover:border-[#ff5917]/30 transition-colors">
      <p className="text-xs text-gray-500">{label}</p>
      <p
        className={`dash-stat-value text-xl md:text-2xl ${
          tone === "green" ? "text-green-400" : tone === "red" ? "text-red-400" : tone === "amber" ? "text-amber-400" : ""
        }`}
      >
        {value}
      </p>
      {hint && <p className="text-[11px] text-gray-500 mt-1">{hint}</p>}
    </div>
  );
  return href ? (
    <Link href={href} className="block h-full">
      {inner}
    </Link>
  ) : (
    inner
  );
}

/** "up 12% on last month" — a number on its own says nothing. */
function Trend({ now, before, goodWhenUp = true }: { now: number; before: number; goodWhenUp?: boolean }) {
  if (!before) return <>no figure for last month</>;
  const change = ((now - before) / Math.abs(before)) * 100;
  const up = change >= 0;
  const good = goodWhenUp ? up : !up;
  return (
    <span className={good ? "text-green-400" : "text-red-400"}>
      {up ? "▲" : "▼"} {Math.abs(Math.round(change * 10) / 10)}% on last month ({formatPrice(before)})
    </span>
  );
}

export function DashboardAnalytics() {
  const [data, setData] = useState<DashboardStatsResponse | null>(null);
  const [siteStats, setSiteStats] = useState<SiteStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    try {
      setData(await fetchApi<DashboardStatsResponse>("/analytics/dashboard-stats"));
    } catch {
      setData(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
    getSiteStats().then(setSiteStats).catch(() => setSiteStats(null));
  }, [load]);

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
    return (
      <div className="text-center py-12">
        <p className="text-gray-400 mb-3">Unable to load the dashboard right now.</p>
        <button type="button" className="dash-btn-ghost" onClick={() => void load()}>
          Try again
        </button>
      </div>
    );
  }

  const c = data.counts;
  const m = data.month;
  const attention =
    c.pendingOrders + c.outOfStockProducts + c.lowStockProducts + (c.unpaidOrders ?? 0);

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        {QUICK_ACTIONS.map((a) => (
          <Link key={a.href} href={a.href} className="dash-btn-ghost text-sm">
            {a.label}
          </Link>
        ))}
        <span className="ml-auto text-[11px] text-gray-500">
          Updated {new Date(data.generatedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
        </span>
        <button
          type="button"
          className="dash-btn-ghost text-sm"
          disabled={refreshing}
          onClick={() => void load(true)}
        >
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {/* ---------------------------------------------------------- today */}
      <section>
        <h3 className="text-sm font-medium text-gray-400 mb-2">
          Today <span className="text-gray-600">· {formatDate(new Date())}</span>
        </h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          <Stat
            label="Sales today"
            value={formatPrice(data.today.revenue)}
            hint={`${data.today.orders} bills`}
            tone="green"
            href="/dashboard/orders"
          />
          <Stat
            label="Milk collected today"
            value={`${data.today.milkLitres.toFixed(1)} L`}
            hint={data.canSeeMoney ? `${formatPrice(data.today.milkProcurement)} owed to farmers` : undefined}
            href="/dashboard/milk-collection"
          />
          {data.canSeeMoney && (
            <Stat
              label="Expenses today"
              value={formatPrice(data.today.expenses)}
              tone="red"
              href="/dashboard/expenses"
            />
          )}
          {data.canSeeMoney && (
            <Stat
              label="Left after today's costs"
              value={formatPrice(data.today.profit)}
              hint="sales − milk − expenses, today only"
              tone={data.today.profit >= 0 ? "green" : "red"}
              href="/dashboard/profit-loss"
            />
          )}
        </div>
      </section>

      {/* ------------------------------------------------------ this month */}
      {data.canSeeMoney && m && (
        <section>
          <h3 className="text-sm font-medium text-gray-400 mb-2">
            {data.monthLabel} <span className="text-gray-600">· 1st to today</span>
          </h3>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            <Stat
              label="Money earned"
              value={formatPrice(m.revenue)}
              hint={<Trend now={m.revenue} before={data.previousMonth?.revenue ?? 0} />}
              tone="green"
            />
            <Stat
              label="Milk bought"
              value={formatPrice(m.milkProcurement)}
              hint={`${m.milkLitres.toFixed(1)} L from farmers`}
              tone="red"
            />
            <Stat
              label="Running expenses"
              value={formatPrice(m.expenses)}
              hint={
                <Trend
                  now={m.expenses}
                  before={data.previousMonth?.expenses ?? 0}
                  goodWhenUp={false}
                />
              }
              tone="red"
            />
            <Stat
              label="What you kept"
              value={formatPrice(m.profit)}
              hint={`${m.margin}% of every ₹100 earned`}
              tone={m.profit >= 0 ? "green" : "red"}
              href="/dashboard/profit-loss"
            />
          </div>
        </section>
      )}

      {/* -------------------------------------------------- money on credit */}
      {data.canSeeMoney && (data.receivables || data.payables) && (
        <section>
          <h3 className="text-sm font-medium text-gray-400 mb-2">
            Money on credit <span className="text-gray-600">· not settled yet</span>
          </h3>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            <Stat
              label="Customers owe you"
              value={formatPrice(data.receivables?.total ?? 0)}
              hint={`${data.receivables?.customers ?? 0} khatas with dues`}
              tone="amber"
              href="/dashboard/customer-ledger"
            />
            <Stat
              label="You owe farmers"
              value={formatPrice(data.payables?.total ?? 0)}
              hint={`${data.payables?.farmers ?? 0} farmers unpaid`}
              tone="amber"
              href="/dashboard/farmers"
            />
            <Stat
              label="Net position"
              value={formatPrice((data.receivables?.total ?? 0) - (data.payables?.total ?? 0))}
              hint="what is coming in, minus what must go out"
            />
            <Stat
              label="Milk collected, all time"
              value={`${(c.totalMilkCollected ?? 0).toFixed(1)} L`}
              href="/dashboard/milk-collection"
            />
          </div>
        </section>
      )}

      {/* -------------------------------------------------- needs attention */}
      <section>
        <h3 className="text-sm font-medium text-gray-400 mb-2">
          Needs attention{" "}
          {attention === 0 && <span className="text-green-400">· nothing pending</span>}
        </h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          <Stat
            label="Orders to process"
            value={c.pendingOrders}
            hint="still marked Pending"
            tone={c.pendingOrders > 0 ? "amber" : undefined}
            href="/dashboard/orders"
          />
          <Stat
            label="Bills not paid"
            value={c.unpaidOrders}
            hint="includes khata sales"
            tone={c.unpaidOrders > 0 ? "amber" : undefined}
            href="/dashboard/orders"
          />
          <Stat
            label="Out of stock"
            value={c.outOfStockProducts}
            tone={c.outOfStockProducts > 0 ? "red" : undefined}
            href="/dashboard/products"
          />
          <Stat
            label="Running low"
            value={c.lowStockProducts}
            hint={
              data.lowStockItems.length
                ? data.lowStockItems
                    .slice(0, 3)
                    .map((p) => `${p.name} (${p.stockQty ?? 0})`)
                    .join(", ")
                : "all stocked up"
            }
            tone={c.lowStockProducts > 0 ? "amber" : undefined}
            href="/dashboard/products"
          />
        </div>
      </section>

      {/* ------------------------------------------------------- the shop */}
      <section>
        <h3 className="text-sm font-medium text-gray-400 mb-2">The shop</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 md:gap-4">
          <Stat label="Customers" value={c.totalCustomers} href="/dashboard/customers" />
          <Stat label="Products" value={c.totalProducts} href="/dashboard/products" />
          <Stat label="Orders, all time" value={c.totalOrders} href="/dashboard/orders" />
          <Stat label="Farmers" value={c.totalFarmers} href="/dashboard/farmers" />
          <Stat label="Employees" value={c.totalEmployees} href="/dashboard/employees" />
        </div>
      </section>

      {siteStats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          <Stat label="Website views" value={siteStats.views.toLocaleString("en-IN")} />
          <Stat label="Website likes" value={siteStats.likes.toLocaleString("en-IN")} />
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 min-w-0">
        <RevenueChart data={data.revenueTrends} />
        <CategoryPieChart data={data.salesByCategory} title="Sales by category · last 6 months" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 min-w-0">
        <div className="dash-card min-w-0">
          <h3 className="text-sm font-medium text-gray-400 mb-3">Latest bills</h3>
          {data.recentOrders.length === 0 ? (
            <p className="text-gray-500 text-sm">No orders yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {data.recentOrders.map((o) => (
                <li key={o._id} className="border-b border-white/5 pb-2">
                  <div className="flex justify-between gap-2">
                    <Link href={`/dashboard/orders/${o._id}`} className="text-[#ff5917] truncate">
                      {o.orderNumber}
                    </Link>
                    <span className="shrink-0">{formatPrice(o.total ?? 0)}</span>
                  </div>
                  <div className="text-[11px] text-gray-500 flex flex-wrap gap-x-2">
                    <span>{o.customer?.name ?? o.user?.name ?? "Walk-in"}</span>
                    <span>· {o.status}</span>
                    {o.paymentStatus === "pending" && <span className="text-amber-400">· unpaid</span>}
                    {o.createdAt && <span>· {formatDate(o.createdAt)}</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="dash-card min-w-0">
          <h3 className="text-sm font-medium text-gray-400 mb-3">New customers</h3>
          {data.recentCustomers.length === 0 ? (
            <p className="text-gray-500 text-sm">No customers yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {data.recentCustomers.map((cust) => (
                <li key={cust._id} className="border-b border-white/5 pb-2">
                  <Link href={`/dashboard/customers/${cust._id}`} className="text-[#ff5917]">
                    {cust.name}
                  </Link>
                  <span className="text-gray-500 block text-[11px]">
                    {cust.phone}
                    {cust.createdAt ? ` · joined ${formatDate(cust.createdAt)}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="dash-card min-w-0">
          <h3 className="text-sm font-medium text-gray-400 mb-3">Latest milk collection</h3>
          {data.recentMilk.length === 0 ? (
            <p className="text-gray-500 text-sm">No collections yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {data.recentMilk.map((mk) => (
                <li key={mk._id} className="flex justify-between gap-2 border-b border-white/5 pb-2">
                  <span className="min-w-0">
                    <span className="block truncate">{mk.farmer?.name ?? mk.collectionNumber}</span>
                    {mk.collectionDate && (
                      <span className="text-[11px] text-gray-500">{formatDate(mk.collectionDate)}</span>
                    )}
                  </span>
                  <span className="shrink-0 text-right">
                    {(mk.quantity ?? 0).toFixed(1)} L
                    {data.canSeeMoney && (
                      <span className="block text-[11px] text-gray-500">
                        {formatPrice(mk.totalAmount ?? 0)}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
