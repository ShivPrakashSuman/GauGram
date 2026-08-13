import "@/styles/dashboard.css";
import { DashboardAuthGuard } from "@/components/dashboard/DashboardAuthGuard";

export const metadata = { title: "Dashboard" };

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardAuthGuard>{children}</DashboardAuthGuard>;
}
