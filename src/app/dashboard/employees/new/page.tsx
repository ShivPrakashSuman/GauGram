"use client";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { EmployeeForm } from "@/components/dashboard/EmployeeForm";

export default function NewEmployeePage() {
  return (
    <DashboardShell title="Add employee">
      <EmployeeForm />
    </DashboardShell>
  );
}
