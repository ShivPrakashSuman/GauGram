"use client";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ProductForm } from "@/components/dashboard/ProductForm";

export default function NewProductPage() {
  return (
    <DashboardShell title="Add product">
      <ProductForm />
    </DashboardShell>
  );
}
