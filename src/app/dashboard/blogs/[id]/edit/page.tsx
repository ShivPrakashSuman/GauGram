"use client";

import { use } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { BlogForm } from "@/components/dashboard/BlogForm";

export default function EditBlogPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <DashboardShell title="Edit blog">
      <BlogForm blogId={id} />
    </DashboardShell>
  );
}
