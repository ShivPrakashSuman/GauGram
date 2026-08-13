import { formatPrice } from "@/lib/utils";
import type { AnalyticsOverview } from "@/types";

interface StatsCardsProps {
  data: AnalyticsOverview;
}

const STATS = [
  { key: "totalRevenue" as const, label: "Total Revenue", format: "currency" },
  { key: "totalOrders" as const, label: "Total Orders", format: "number" },
  { key: "totalCustomers" as const, label: "Customers", format: "number" },
  { key: "pendingOrders" as const, label: "Pending Orders", format: "number" },
];

export function StatsCards({ data }: StatsCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
      {STATS.map(({ key, label, format }) => {
        const value = data[key] ?? 0;
        return (
          <div key={key} className="dash-card">
            <p className="text-sm text-gray-400 mb-1">{label}</p>
            <p className="dash-stat-value">
              {format === "currency" ? formatPrice(value) : value.toLocaleString()}
            </p>
          </div>
        );
      })}
    </div>
  );
}
