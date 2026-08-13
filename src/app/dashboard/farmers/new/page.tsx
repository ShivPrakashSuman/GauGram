"use client";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { FarmerForm } from "@/components/dashboard/FarmerForm";

export default function NewFarmerPage() {
  return (
    <DashboardShell title="Add farmer">
      <FarmerForm />
    </DashboardShell>
  );
}
