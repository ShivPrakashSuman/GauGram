"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

const CHART_HEIGHT = 260;

export interface RevenuePoint {
  label: string;
  monthLabel?: string;
  revenue: number;
  orders?: number;
}

interface RevenueChartProps {
  data: RevenuePoint[];
}

/** ₹1,20,000 — full precision, for the tooltip and the headline. */
const rupees = (n: number) =>
  `₹${Math.round(n).toLocaleString("en-IN")}`;

/**
 * Axis ticks in Indian short form: ₹1.2L, ₹85k, ₹0.
 *
 * The old chart printed raw numbers ("120000"), which is both wide enough to
 * crowd the plot and ambiguous about its unit.
 */
function shortRupees(n: number) {
  if (n === 0) return "₹0";
  const abs = Math.abs(n);
  if (abs >= 1e7) return `₹${(n / 1e7).toFixed(abs >= 1e8 ? 0 : 1)}Cr`;
  if (abs >= 1e5) return `₹${(n / 1e5).toFixed(abs >= 1e6 ? 0 : 1)}L`;
  if (abs >= 1e3) return `₹${Math.round(n / 1e3)}k`;
  return `₹${Math.round(n)}`;
}

interface TooltipPayload {
  payload: RevenuePoint;
}

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
}) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="revenue-chart__tooltip">
      <p className="revenue-chart__tooltip-month">{point.monthLabel ?? point.label}</p>
      <p className="revenue-chart__tooltip-value">{rupees(point.revenue)}</p>
      {point.orders != null && (
        <p className="revenue-chart__tooltip-meta">
          {point.orders === 1 ? "1 bill" : `${point.orders} bills`}
          {point.orders > 0 && ` · avg ${rupees(point.revenue / point.orders)}`}
        </p>
      )}
    </div>
  );
}

/**
 * Revenue over the last six months.
 *
 * One measure on one axis, deliberately. Bills-per-month rides along in the
 * tooltip rather than as a second plotted series: rupees and bill counts differ
 * by orders of magnitude, so sharing a plot would need a second y-scale, and the
 * alignment between two scales is arbitrary — it draws a correlation that is not
 * in the data.
 *
 * The series colour is a validated step per theme, not one hex flipped by
 * opacity. On the light dashboard surface the brand `#ff5917` measures 2.64:1,
 * under the 3:1 floor for a mark; `#e0501a` is the nearest step that clears it
 * while still reading as the brand. The dark surface needs the opposite nudge —
 * `#ff5917` sits at OKLCH L 0.681, above the 0.67 ceiling for the dark band —
 * so `#ee6428` is used there. Both pass lightness, chroma and contrast.
 *
 * The table toggle is not decoration: it is the accessibility fallback for the
 * exact figures, and it is what lets a reader who cannot separate the fill from
 * the surface still read the data.
 */
export function RevenueChart({ data }: RevenueChartProps) {
  const [ready, setReady] = useState(false);
  const [showTable, setShowTable] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  const points = data.length ? data : [{ label: "—", revenue: 0, orders: 0 }];

  const summary = useMemo(() => {
    const total = data.reduce((sum, d) => sum + d.revenue, 0);
    const bills = data.reduce((sum, d) => sum + (d.orders ?? 0), 0);
    // Latest month against the one before it — the question a trend chart is
    // actually asked. Needs two months of data to mean anything.
    const last = data[data.length - 1]?.revenue ?? 0;
    const prev = data[data.length - 2]?.revenue ?? 0;
    const change =
      data.length >= 2 && prev > 0 ? Math.round(((last - prev) / prev) * 1000) / 10 : null;
    return { total, bills, change };
  }, [data]);

  return (
    <div className="dash-card revenue-chart w-full min-w-0 overflow-hidden">
      <div className="revenue-chart__head">
        <div className="min-w-0">
          <h3 className="revenue-chart__title">Revenue Trends</h3>
          <p className="revenue-chart__total">{rupees(summary.total)}</p>
          <p className="revenue-chart__sub">
            last 6 months
            {summary.bills > 0 && ` · ${summary.bills.toLocaleString("en-IN")} bills`}
            {summary.change != null && (
              <>
                {" · "}
                <span
                  className={
                    summary.change >= 0
                      ? "revenue-chart__delta is-up"
                      : "revenue-chart__delta is-down"
                  }
                >
                  {summary.change >= 0 ? "▲" : "▼"} {Math.abs(summary.change)}%
                </span>
                {" vs last month"}
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          className="revenue-chart__toggle"
          onClick={() => setShowTable((v) => !v)}
          aria-pressed={showTable}
        >
          {showTable ? "Chart" : "Table"}
        </button>
      </div>

      {showTable ? (
        <div className="revenue-chart__table-wrap" style={{ maxHeight: CHART_HEIGHT }}>
          <table className="revenue-chart__table">
            <caption className="sr-only">Revenue and bill count by month</caption>
            <thead>
              <tr>
                <th scope="col">Month</th>
                <th scope="col">Revenue</th>
                <th scope="col">Bills</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.label}>
                  <th scope="row">{p.monthLabel ?? p.label}</th>
                  <td>{rupees(p.revenue)}</td>
                  <td>{p.orders ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="w-full min-w-0" style={{ height: CHART_HEIGHT }}>
          {ready ? (
            <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
              <AreaChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--rev-series)" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="var(--rev-series)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                {/* Horizontal only, hairline, solid: dashing a gridline adds noise
                    and competes with the data for attention. */}
                <CartesianGrid
                  vertical={false}
                  stroke="var(--rev-grid)"
                  strokeWidth={1}
                />
                <XAxis
                  dataKey="label"
                  stroke="var(--rev-axis)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  dy={6}
                />
                <YAxis
                  stroke="var(--rev-axis)"
                  fontSize={11}
                  width={56}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={shortRupees}
                />
                <Tooltip
                  content={<ChartTooltip />}
                  cursor={{ stroke: "var(--rev-series)", strokeWidth: 1, strokeOpacity: 0.5 }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="var(--rev-series)"
                  strokeWidth={2}
                  fill="url(#revGrad)"
                  activeDot={{
                    r: 5,
                    fill: "var(--rev-series)",
                    // A 2px surface ring keeps the marker readable where it sits
                    // on top of the fill.
                    stroke: "var(--rev-surface)",
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full animate-pulse rounded-lg bg-white/5" aria-hidden />
          )}
        </div>
      )}
    </div>
  );
}
