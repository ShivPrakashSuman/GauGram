"use client";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { BlogForm } from "@/components/dashboard/BlogForm";

export default function NewBlogPage() {
  return (
    <DashboardShell title="New blog post">
      <BlogForm />
    </DashboardShell>
  );
}
