import "@/styles/dashboard.css";
import { DashboardAuthGuard } from "@/components/dashboard/DashboardAuthGuard";
import { DashboardLayoutShell } from "@/components/dashboard/DashboardShell";

export const metadata = { title: "Dashboard" };

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardAuthGuard>
      <DashboardLayoutShell>{children}</DashboardLayoutShell>
    </DashboardAuthGuard>
  );
}
