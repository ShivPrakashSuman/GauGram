"use client";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { DashboardAnalytics } from "@/components/dashboard/DashboardAnalytics";

export default function DashboardPage() {
  return (
    <DashboardShell title="Analytics Overview">
      <DashboardAnalytics />
    </DashboardShell>
  );
}
