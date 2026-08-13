"use client";

import { use } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ProductForm } from "@/components/dashboard/ProductForm";

export default function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <DashboardShell title="Edit product">
      <ProductForm productId={id} />
    </DashboardShell>
  );
}
