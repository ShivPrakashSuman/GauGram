"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { canAccessRoute } from "@/lib/dashboard/role-nav";
import { isStaffRole } from "@/lib/auth-redirect";
import type { UserRole } from "@/types";

export { isStaffRole };

export function DashboardAuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = useSession();
  
  const user = session?.user as { role?: UserRole; department?: string } | undefined;
  const isAuthenticated = !!user;
  const role = user?.role;
  const department = user?.department;

  useEffect(() => {
    if (isPending) return;

    if (!isAuthenticated) {
      const redirect = encodeURIComponent(pathname || "/dashboard");
      router.replace(`/login?redirect=${redirect}`);
      return;
    }

    if (!isStaffRole(role)) {
      router.replace("/account");
      return;
    }

    if (!canAccessRoute(pathname || "/dashboard", role, department)) {
      router.replace("/dashboard");
    }
  }, [isPending, isAuthenticated, role, department, router, pathname]);

  if (isPending) {
    return (
      <div className="dashboard-root flex items-center justify-center min-h-screen">
        <div className="animate-pulse text-orange-500">Loading dashboard...</div>
      </div>
    );
  }

  if (!isAuthenticated || !isStaffRole(role)) {
    return (
      <div className="dashboard-root flex items-center justify-center min-h-screen">
        <div className="animate-pulse text-orange-500">Redirecting...</div>
      </div>
    );
  }

  if (!canAccessRoute(pathname || "/dashboard", role, department)) {
    return (
      <div className="dashboard-root flex items-center justify-center min-h-screen">
        <div className="animate-pulse text-orange-500">Redirecting...</div>
      </div>
    );
  }

  return <>{children}</>;
}
