import { api, fetchPaginatedApi } from "@/lib/api";

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ListParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  [key: string]: string | number | boolean | undefined;
}

export async function fetchDashboardList<T>(
  endpoint: string,
  params: ListParams = {}
) {
  const query: Record<string, string | number | boolean> = {
    page: params.page ?? 1,
    limit: params.limit ?? 20,
    sortBy: params.sortBy ?? "createdAt",
    sortOrder: params.sortOrder ?? "desc",
  };
  Object.entries(params).forEach(([k, v]) => {
    if (["page", "limit", "sortBy", "sortOrder"].includes(k)) return;
    if (v !== undefined && v !== "") query[k] = v as string | number | boolean;
  });
  return fetchPaginatedApi<T>(endpoint, query);
}

export async function uploadDashboardFile(file: File, folder = "products") {
  const form = new FormData();
  form.append("file", file);
  form.append("folder", folder);
  const { data } = await api.post<{
    status: boolean;
    data: { url: string; fileId: string };
  }>("/upload", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data.data;
}

export function exportToCsv<T extends Record<string, unknown>>(
  rows: T[],
  columns: { key: keyof T; label: string }[],
  filename: string
) {
  const header = columns.map((c) => c.label).join(",");
  const body = rows
    .map((row) =>
      columns
        .map((c) => {
          const val = row[c.key];
          const str = val == null ? "" : String(val);
          return `"${str.replace(/"/g, '""')}"`;
        })
        .join(",")
    )
    .join("\n");
  const blob = new Blob([`${header}\n${body}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
