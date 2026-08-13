"use client";

import { useEffect, useState } from "react";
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

interface RevenueChartProps {
  data: { label: string; revenue: number }[];
}

export function RevenueChart({ data }: RevenueChartProps) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  const chartData = data.length
    ? data
    : [{ label: "—", revenue: 0 }];

  return (
    <div className="dash-card w-full min-w-0 overflow-hidden">
      <h3 className="text-sm font-medium text-gray-400 mb-4">Revenue Trends</h3>
      <div className="w-full min-w-0" style={{ height: CHART_HEIGHT }}>
        {ready ? (
          <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
            <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ff5917" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#ff5917" stopOpacity={0} />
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
              />
              <Area type="monotone" dataKey="revenue" stroke="#ff5917" fill="url(#revGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full w-full animate-pulse rounded-lg bg-white/5" aria-hidden />
        )}
      </div>
    </div>
  );
}
