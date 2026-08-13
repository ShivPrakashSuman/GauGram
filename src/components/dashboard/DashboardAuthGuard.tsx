"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { canAccessRoute } from "@/lib/dashboard/role-nav";

export function isStaffRole(role?: string) {
  return ["super_admin", "admin", "employee", "farmer"].includes(role || "");
}

export function DashboardAuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = useSession();
  
  const user = session?.user;
  const isAuthenticated = !!user;
  const department = (user as { department?: string } | null)?.department;

  useEffect(() => {
    if (isPending) return;

    if (!isAuthenticated || !isStaffRole((user as any)?.role as any)) {
      const redirect = encodeURIComponent(pathname || "/dashboard");
      router.replace(`/login?redirect=${redirect}`);
      return;
    }

    if (!canAccessRoute(pathname || "/dashboard", (user as any)?.role as any, department)) {
      router.replace("/dashboard");
    }
  }, [isPending, isAuthenticated, (user as any)?.role, department, router, pathname]);

  if (isPending) {
    return (
      <div className="dashboard-root flex items-center justify-center min-h-screen">
        <div className="animate-pulse text-orange-500">Loading dashboard...</div>
      </div>
    );
  }

  if (!isAuthenticated || !isStaffRole((user as any)?.role as any)) {
    return (
      <div className="dashboard-root flex items-center justify-center min-h-screen">
        <div className="animate-pulse text-orange-500">Redirecting...</div>
      </div>
    );
  }

  if (!canAccessRoute(pathname || "/dashboard", (user as any)?.role as any, department)) {
    return (
      <div className="dashboard-root flex items-center justify-center min-h-screen">
        <div className="animate-pulse text-orange-500">Redirecting...</div>
      </div>
    );
  }

  return <>{children}</>;
}
