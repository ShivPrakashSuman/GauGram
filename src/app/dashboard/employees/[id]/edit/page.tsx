"use client";

import { use } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { EmployeeForm } from "@/components/dashboard/EmployeeForm";

export default function EditEmployeePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <DashboardShell title="Edit employee">
      <EmployeeForm employeeId={id} />
    </DashboardShell>
  );
}
