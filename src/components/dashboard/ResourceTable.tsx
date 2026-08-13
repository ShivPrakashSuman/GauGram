"use client";

import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type RowSelectionState,
} from "@tanstack/react-table";
import { useEffect, useState } from "react";
import type { PaginationMeta } from "@/lib/dashboard/api";

interface ResourceTableProps<T> {
  data: T[];
  columns: ColumnDef<T, unknown>[];
  pagination?: PaginationMeta;
  loading?: boolean;
  search?: string;
  onSearchChange?: (value: string) => void;
  onPageChange?: (page: number) => void;
  onExport?: () => void;
  enableSelection?: boolean;
  onSelectionChange?: (rows: T[]) => void;
  emptyMessage?: string;
}

export function ResourceTable<T extends { _id?: string }>({
  data,
  columns,
  pagination,
  loading,
  search,
  onSearchChange,
  onPageChange,
  onExport,
  enableSelection,
  onSelectionChange,
  emptyMessage = "No records found.",
}: ResourceTableProps<T>) {
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const table = useReactTable({
    data,
    columns,
    state: { rowSelection },
    enableRowSelection: enableSelection,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row, index) => row._id ?? `row-${index}`,
  });

  useEffect(() => {
    if (!onSelectionChange) return;
    const selected = table.getSelectedRowModel().rows.map((r) => r.original);
    onSelectionChange(selected);
  }, [rowSelection, table, onSelectionChange, data]);

  return (
    <div className="dash-card min-w-0">
      <div className="flex flex-col sm:flex-row gap-3 mb-4 justify-between">
        {onSearchChange && (
          <input
            className="dash-input max-w-sm"
            placeholder="Search..."
            value={search ?? ""}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        )}
        {onExport && (
          <button type="button" className="dash-btn-ghost text-sm shrink-0" onClick={onExport}>
            Export CSV
          </button>
        )}
      </div>

      {loading ? (
        <div className="dash-skeleton h-48 rounded-lg" />
      ) : data.length === 0 ? (
        <p className="text-gray-400 text-center py-10">{emptyMessage}</p>
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead className="sticky top-0 bg-[#111] z-10">
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((h) => (
                    <th key={h.id} className="whitespace-nowrap">
                      {flexRender(h.column.columnDef.header, h.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="hover:bg-white/5 transition-colors">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="align-middle">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 mt-4 text-sm text-gray-400">
          <span>
            {pagination.total} records · Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              className="dash-btn-ghost text-sm"
              disabled={!pagination.hasPrev}
              onClick={() => onPageChange?.(pagination.page - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              className="dash-btn-ghost text-sm"
              disabled={!pagination.hasNext}
              onClick={() => onPageChange?.(pagination.page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
