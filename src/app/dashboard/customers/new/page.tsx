"use client";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { CustomerForm } from "@/components/dashboard/CustomerForm";

export default function NewCustomerPage() {
  return (
    <DashboardShell title="Add customer">
      <CustomerForm />
    </DashboardShell>
  );
}
