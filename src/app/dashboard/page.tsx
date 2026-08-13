"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { DashboardAnalytics } from "@/components/dashboard/DashboardAnalytics";
import { OrderNotificationPoller } from "@/components/dashboard/OrderNotificationPoller";
import { useAuthStore } from "@/stores/auth-store";

export default function DashboardPage() {
  const role = useAuthStore((s) => s.user?.role);
  const router = useRouter();

  // Farmers have no analytics access — send them to their own records.
  useEffect(() => {
    if (role === "farmer") router.replace("/dashboard/my-payments");
  }, [role, router]);

  if (role === "farmer") return null;

  return (
    <DashboardShell title="Analytics Overview">
      <OrderNotificationPoller />
      <DashboardAnalytics />
    </DashboardShell>
  );
}
