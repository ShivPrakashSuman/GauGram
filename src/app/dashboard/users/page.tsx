"use client";

import { DashboardShell } from "@/components/dashboard/DashboardShell";

export default function UsersPage() {
  return (
    <DashboardShell title="User Management">
      <div className="dash-card">
        <p className="text-gray-400 text-sm">
          User management is handled through the Employees module and auth system. Super admins can seed users via backend.
        </p>
      </div>
    </DashboardShell>
  );
}
