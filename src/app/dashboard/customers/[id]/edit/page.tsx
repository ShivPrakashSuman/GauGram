"use client";

import { use } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { CustomerForm } from "@/components/dashboard/CustomerForm";

export default function EditCustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <DashboardShell title="Edit customer">
      <CustomerForm customerId={id} />
    </DashboardShell>
  );
}
