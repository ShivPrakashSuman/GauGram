"use client";

import { use } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { FarmerForm } from "@/components/dashboard/FarmerForm";

export default function EditFarmerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <DashboardShell title="Edit farmer">
      <FarmerForm farmerId={id} />
    </DashboardShell>
  );
}
