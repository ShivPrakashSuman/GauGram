"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { DashboardShell } from "./DashboardShell";
import { ResourceTable } from "./ResourceTable";
import { exportToCsv, fetchDashboardList } from "@/lib/dashboard/api";
import type { PaginationMeta } from "@/lib/dashboard/api";

interface PaginatedModulePageProps {
  title: string;
  endpoint: string;
  columns: ColumnDef<Record<string, unknown>, unknown>[];
  searchParam?: string;
  extraParams?: Record<string, string | number | boolean>;
  exportColumns?: { key: keyof Record<string, unknown>; label: string }[];
}

export function PaginatedModulePage({
  title,
  endpoint,
  columns,
  searchParam = "search",
  extraParams,
  exportColumns,
}: PaginatedModulePageProps) {
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | undefined>();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  const reqIdRef = useRef(0);

  const load = useCallback(async () => {
    // Guard against out-of-order responses: only the most recent request may
    // write state, so a slow earlier fetch can't clobber fresher results.
    const reqId = ++reqIdRef.current;
    setLoading(true);
    try {
      const params: Record<string, string | number | boolean> = {
        page,
        limit: 20,
        ...extraParams,
      };
      if (debouncedSearch) params[searchParam] = debouncedSearch;
      const { items, pagination: p } = await fetchDashboardList<Record<string, unknown>>(
        endpoint,
        params
      );
      if (reqId !== reqIdRef.current) return;
      setRows(items);
      setPagination(p);
    } catch {
      if (reqId !== reqIdRef.current) return;
      setRows([]);
      setPagination(undefined);
    } finally {
      if (reqId === reqIdRef.current) setLoading(false);
    }
  }, [endpoint, page, debouncedSearch, searchParam, extraParams]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const exportCols = useMemo(
    () =>
      exportColumns ??
      columns
        .filter((c) => "accessorKey" in c && c.accessorKey)
        .map((c) => ({
          key: (c as { accessorKey: string }).accessorKey as keyof Record<string, unknown>,
          label: String(c.header ?? (c as { accessorKey: string }).accessorKey),
        })),
    [columns, exportColumns]
  );

  return (
    <DashboardShell title={title}>
      <ResourceTable
        data={rows}
        columns={columns}
        pagination={pagination}
        loading={loading}
        search={search}
        onSearchChange={setSearch}
        onPageChange={setPage}
        onExport={() => exportToCsv(rows, exportCols, `${title.toLowerCase().replace(/\s+/g, "-")}.csv`)}
        emptyMessage={`No ${title.toLowerCase()} yet.`}
      />
    </DashboardShell>
  );
}
