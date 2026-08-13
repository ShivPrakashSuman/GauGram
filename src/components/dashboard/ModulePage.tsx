"use client";

import { useEffect, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { DashboardShell } from "./DashboardShell";
import { DataTable } from "./DataTable";
import { fetchApi } from "@/lib/api";

interface ModulePageProps {
  title: string;
  endpoint: string;
  columns: ColumnDef<Record<string, unknown>, unknown>[];
}

export function ModulePage({ title, endpoint, columns }: ModulePageProps) {
  const [data, setData] = useState<Record<string, unknown>[]>([]);

  useEffect(() => {
    fetchApi<Record<string, unknown>[]>(endpoint)
      .then((d) => setData(Array.isArray(d) ? d : []))
      .catch(() => setData([]));
  }, [endpoint]);

  return (
    <DashboardShell title={title}>
      <DataTable data={data} columns={columns} />
    </DashboardShell>
  );
}
