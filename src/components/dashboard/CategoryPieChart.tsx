"use client";

import { useEffect, useState } from "react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";

const COLORS = ["#ff5917", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7", "#ec4899", "#14b8a6", "#64748b"];
const HEIGHT = 260;

interface CategoryPieChartProps {
  data: { name: string; value: number }[];
  /** What the slices are — the same chart serves sales and expenses. */
  title?: string;
}

export function CategoryPieChart({ data, title = "Sales by Category" }: CategoryPieChartProps) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  const chartData = data.filter((d) => d.value > 0);

  return (
    <div className="dash-card w-full min-w-0 overflow-hidden">
      <h3 className="text-sm font-medium text-gray-400 mb-4">{title}</h3>
      <div className="w-full min-w-0" style={{ height: HEIGHT }}>
        {ready && chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={HEIGHT}>
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={2}
              >
                {chartData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: "#1a1a1a",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 8,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-gray-500 text-sm text-center py-16">No category sales data yet.</p>
        )}
      </div>
    </div>
  );
}
