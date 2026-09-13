"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { CategoryPieChart } from "@/components/dashboard/CategoryPieChart";
import { RangePicker, defaultRange, describeRange, type DateRange } from "@/components/dashboard/RangePicker";
import { fetchApi } from "@/lib/api";
import { exportToCsv } from "@/lib/dashboard/api";
import { EXPENSE_CATEGORIES } from "@/lib/dashboard/entities";
import { formatPrice } from "@/lib/utils";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

interface Statement {
  revenue: number;
  orderCount: number;
  revenueByChannel: { channel: string; total: number; orders: number }[];
  expenses: number;
  expenseCount: number;
  expensesByCategory: { category: string; total: number; count: number }[];
  milkProcurement: number;
  milkLitres: number;
  totalCost: number;
  profit: number;
  margin: number;
}

interface ProfitLoss extends Statement {
  previous: Statement;
  range: { from: string; to: string; days: number; previousFrom: string; previousTo: string };
}

const CHANNEL_LABELS: Record<string, string> = {
  online: "Website orders",
  pos: "Counter (POS)",
  counter: "Quick daily sales",
};

const categoryLabel = (id: string) =>
  EXPENSE_CATEGORIES.find((c) => c.value === id)?.label ?? id;

/** "up 12%" / "down 4%" against the same length of time just before. */
function Delta({ now, before, goodWhenUp = true }: { now: number; before: number; goodWhenUp?: boolean }) {
  if (!before) {
    return <span className="text-gray-500 text-xs">no figure for the period before</span>;
  }
  const change = ((now - before) / Math.abs(before)) * 100;
  const up = change >= 0;
  const good = goodWhenUp ? up : !up;
  return (
    <span className={`text-xs ${good ? "text-green-400" : "text-red-400"}`}>
      {up ? "▲" : "▼"} {Math.abs(Math.round(change * 10) / 10)}% vs {formatPrice(before)} before
    </span>
  );
}

function StatementRow({
  label,
  hint,
  value,
  tone,
  strong,
  indent,
}: {
  label: string;
  hint?: string;
  value: number;
  tone?: "minus" | "total";
  strong?: boolean;
  indent?: boolean;
}) {
  return (
    <div
      className={`flex items-baseline justify-between gap-4 py-2 ${
        tone === "total" ? "border-t border-white/15 mt-1 pt-3" : "border-b border-white/5"
      } ${indent ? "pl-4" : ""}`}
    >
      <span className={strong ? "font-semibold" : indent ? "text-sm text-gray-400" : "text-gray-300"}>
        {label}
        {hint && <span className="block text-[11px] text-gray-500">{hint}</span>}
      </span>
      <span
        className={`tabular-nums whitespace-nowrap ${strong ? "text-lg font-semibold" : ""} ${
          tone === "minus" ? "text-red-400" : tone === "total" ? "" : ""
        }`}
      >
        {tone === "minus" ? "− " : ""}
        {formatPrice(Math.abs(value))}
      </span>
    </div>
  );
}

export default function ProfitLossPage() {
  const [range, setRange] = useState<DateRange>(defaultRange);
  const [data, setData] = useState<ProfitLoss | null>(null);
  const [revenueTrend, setRevenueTrend] = useState<{ _id: string; revenue: number }[]>([]);
  const [expenseTrend, setExpenseTrend] = useState<{ _id: string; total: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    if (!range.from || !range.to) return;
    setLoading(true);
    setFailed(false);
    try {
      const params = { from: range.from, to: range.to };
      const [pl, revenue, expenses] = await Promise.all([
        fetchApi<ProfitLoss>("/analytics/profit-loss", params),
        fetchApi<{ _id: string; revenue: number }[]>("/analytics/revenue/trends", params).catch(() => []),
        fetchApi<{ trend: { _id: string; total: number }[] }>("/analytics/expenses", params).catch(
          () => ({ trend: [] })
        ),
      ]);
      setData(pl);
      setRevenueTrend(revenue ?? []);
      setExpenseTrend(expenses.trend ?? []);
    } catch {
      setData(null);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    void load();
  }, [load]);

  // One chart with both lines: the gap between them is the profit.
  const chart = useMemo(() => {
    const labels = [...new Set([...revenueTrend.map((r) => r._id), ...expenseTrend.map((r) => r._id)])].sort();
    const revenueBy = new Map(revenueTrend.map((r) => [r._id, r.revenue]));
    const expenseBy = new Map(expenseTrend.map((r) => [r._id, r.total]));
    return labels.map((label) => ({
      label: label.length === 7 ? label : label.slice(5),
      revenue: revenueBy.get(label) ?? 0,
      spend: expenseBy.get(label) ?? 0,
    }));
  }, [revenueTrend, expenseTrend]);

  const expensePie = useMemo(
    () =>
      (data?.expensesByCategory ?? []).map((c) => ({
        name: categoryLabel(c.category),
        value: c.total,
      })),
    [data]
  );

  function exportStatement() {
    if (!data) return;
    exportToCsv(
      [
        { line: "Revenue (bills raised)", amount: data.revenue },
        ...data.revenueByChannel.map((c) => ({
          line: `   ${CHANNEL_LABELS[c.channel] ?? c.channel}`,
          amount: c.total,
        })),
        { line: "Milk bought from farmers", amount: -data.milkProcurement },
        { line: "Operating expenses", amount: -data.expenses },
        ...data.expensesByCategory.map((c) => ({
          line: `   ${categoryLabel(c.category)}`,
          amount: -c.total,
        })),
        { line: "Net profit", amount: data.profit },
      ],
      [
        { key: "line", label: `Profit & Loss ${range.from} to ${range.to}` },
        { key: "amount", label: "Amount" },
      ],
      `profit-loss-${range.from}-to-${range.to}.csv`
    );
  }

  return (
    <DashboardShell title="Profit & Loss">
      <RangePicker value={range} onChange={setRange}>
        <button type="button" className="dash-btn-ghost" onClick={exportStatement} disabled={!data}>
          Export CSV
        </button>
      </RangePicker>

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="dash-skeleton h-24 rounded-lg" />
            ))}
          </div>
          <div className="dash-skeleton h-64 rounded-lg" />
        </div>
      ) : failed || !data ? (
        <p className="text-gray-400 text-center py-12">Could not load the figures for this period.</p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4 min-w-0">
            <div className="dash-card">
              <p className="text-gray-400 text-sm">Money earned</p>
              <p className="dash-stat-value text-green-400">{formatPrice(data.revenue)}</p>
              <p className="text-gray-500 text-xs mt-1">{data.orderCount} bills raised</p>
              <Delta now={data.revenue} before={data.previous.revenue} />
            </div>
            <div className="dash-card">
              <p className="text-gray-400 text-sm">Milk bought</p>
              <p className="dash-stat-value text-red-400">{formatPrice(data.milkProcurement)}</p>
              <p className="text-gray-500 text-xs mt-1">{data.milkLitres.toFixed(1)} L from farmers</p>
              <Delta now={data.milkProcurement} before={data.previous.milkProcurement} goodWhenUp={false} />
            </div>
            <div className="dash-card">
              <p className="text-gray-400 text-sm">Running expenses</p>
              <p className="dash-stat-value text-red-400">{formatPrice(data.expenses)}</p>
              <p className="text-gray-500 text-xs mt-1">{data.expenseCount} entries</p>
              <Delta now={data.expenses} before={data.previous.expenses} goodWhenUp={false} />
            </div>
            <div className="dash-card">
              <p className="text-gray-400 text-sm">What you kept</p>
              <p className={`dash-stat-value ${data.profit >= 0 ? "text-green-400" : "text-red-400"}`}>
                {formatPrice(data.profit)}
              </p>
              <p className="text-gray-500 text-xs mt-1">
                {data.margin}% of every ₹100 earned{data.profit < 0 ? " — a loss" : ""}
              </p>
              <Delta now={data.profit} before={data.previous.profit} />
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 mb-4 min-w-0">
            {/* The whole calculation, line by line, in the order it happens. */}
            <div className="dash-card min-w-0">
              <h3 className="text-sm font-medium text-gray-400 mb-1">How this profit is worked out</h3>
              <p className="text-[11px] text-gray-500 mb-3">{describeRange(range)}</p>

              <StatementRow
                label="Money earned from sales"
                hint={`${data.orderCount} bills — website, counter and khata sales`}
                value={data.revenue}
              />
              {data.revenueByChannel.map((c) => (
                <StatementRow
                  key={c.channel}
                  indent
                  label={`${CHANNEL_LABELS[c.channel] ?? c.channel} (${c.orders})`}
                  value={c.total}
                />
              ))}

              <StatementRow
                label="Milk bought from farmers"
                hint={`${data.milkLitres.toFixed(1)} litres collected in this period`}
                value={data.milkProcurement}
                tone="minus"
              />

              <StatementRow
                label="Running expenses"
                hint={`${data.expenseCount} entries`}
                value={data.expenses}
                tone="minus"
              />
              {data.expensesByCategory.map((c) => (
                <StatementRow
                  key={c.category}
                  indent
                  label={`${categoryLabel(c.category)} (${c.count})`}
                  value={c.total}
                />
              ))}

              <StatementRow label="Net profit" value={data.profit} tone="total" strong />

              <p className="text-[11px] text-gray-500 mt-3 leading-relaxed">
                A sale counts on the day the bill is made, even if it went on a customer&apos;s khata
                and the money comes later. Milk counts on the day it is collected, even if the farmer
                is paid at month end. So this is the profit of the trade done in this period — not the
                cash that moved through the box.
              </p>
            </div>

            <div className="min-w-0 space-y-4">
              <div className="dash-card w-full min-w-0 overflow-hidden">
                <h3 className="text-sm font-medium text-gray-400 mb-4">
                  Earnings against spending
                  <span className="text-gray-500 font-normal"> — the gap is your profit</span>
                </h3>
                <div className="w-full min-w-0" style={{ height: 260 }}>
                  <ResponsiveContainer width="100%" height={260}>
                    <ComposedChart data={chart} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="plRev" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#22c55e" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="label" stroke="#6b7280" fontSize={11} />
                      <YAxis stroke="#6b7280" fontSize={11} width={48} />
                      <Tooltip
                        contentStyle={{
                          background: "#1a1a1a",
                          border: "1px solid rgba(255,255,255,0.1)",
                          borderRadius: 8,
                        }}
                        formatter={(value, name) => [
                          formatPrice(Number(value) || 0),
                          name === "revenue" ? "Earned" : "Expenses",
                        ]}
                      />
                      <Legend
                        formatter={(v) => (v === "revenue" ? "Earned" : "Expenses")}
                        wrapperStyle={{ fontSize: 12 }}
                      />
                      <Area type="monotone" dataKey="revenue" stroke="#22c55e" fill="url(#plRev)" />
                      <Line type="monotone" dataKey="spend" stroke="#ef4444" dot={false} strokeWidth={2} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-[11px] text-gray-500 mt-2">
                  Milk purchases are not on this chart — they are shown separately above, because they
                  are the cost of the goods themselves.
                </p>
              </div>

              <CategoryPieChart data={expensePie} title="Where the expense money went" />
            </div>
          </div>

          <p className="text-xs text-gray-500">
            Expense entries come from{" "}
            <Link href="/dashboard/expenses" className="text-[#ff5917]">
              Expenses
            </Link>
            , milk purchases from{" "}
            <Link href="/dashboard/milk-collection" className="text-[#ff5917]">
              Milk Collection
            </Link>
            . Correct anything there and this page follows.
          </p>
        </>
      )}
    </DashboardShell>
  );
}
