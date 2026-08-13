"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { useAuthStore } from "@/stores/auth-store";
import { fetchDashboardList } from "@/lib/dashboard/api";

interface Person {
  _id: string;
  name?: string;
  phone?: string;
  email?: string;
  village?: string;
  designation?: string;
  employeeCode?: string;
  user?: { name?: string; email?: string; phone?: string };
}

type GroupKey = "customers" | "farmers" | "employees" | "franchises";

interface Group {
  key: GroupKey;
  label: string;
  endpoint: string;
  href: (p: Person) => string;
  superAdminOnly?: boolean;
}

const GROUPS: Group[] = [
  { key: "customers", label: "Customers", endpoint: "/customers", href: (p) => `/dashboard/customers/${p._id}` },
  { key: "farmers", label: "Farmers", endpoint: "/farmers", href: (p) => `/dashboard/farmers/${p._id}` },
  { key: "employees", label: "Employees", endpoint: "/employees", href: (p) => `/dashboard/employees/${p._id}/edit` },
  { key: "franchises", label: "Franchises", endpoint: "/franchises", href: () => `/dashboard/franchises`, superAdminOnly: true },
];

const personName = (p: Person) => p.name || p.user?.name || "—";
const personPhone = (p: Person) => p.phone || p.user?.phone || "";
const personEmail = (p: Person) => p.email || p.user?.email || "";

export default function PeoplePage() {
  const role = useAuthStore((s) => s.user?.role);
  const isSuperAdmin = role === "super_admin";

  const groups = useMemo(
    () => GROUPS.filter((g) => !g.superAdminOnly || isSuperAdmin),
    [isSuperAdmin]
  );

  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [results, setResults] = useState<Record<string, Person[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    const nextCounts: Record<string, number> = {};
    const nextResults: Record<string, Person[]> = {};
    await Promise.all(
      groups.map(async (g) => {
        try {
          const params: Record<string, string | number> = { limit: debounced ? 25 : 6 };
          if (debounced) params.search = debounced;
          const { items, pagination } = await fetchDashboardList<Person>(g.endpoint, params);
          nextResults[g.key] = items;
          nextCounts[g.key] = pagination.total;
        } catch {
          nextResults[g.key] = [];
          nextCounts[g.key] = 0;
        }
      })
    );
    setCounts(nextCounts);
    setResults(nextResults);
    setLoading(false);
  }, [groups, debounced]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <DashboardShell title="People">
      <div className={`grid grid-cols-2 ${isSuperAdmin ? "lg:grid-cols-4" : "lg:grid-cols-3"} gap-4 mb-4`}>
        {groups.map((g) => (
          <div key={g.key} className="dash-card">
            <p className="text-gray-400 text-xs">{g.label}</p>
            <p className="dash-stat-value">{counts[g.key] ?? 0}</p>
          </div>
        ))}
      </div>

      <div className="dash-card mb-4">
        <label className="dash-label">Search everyone by name or phone</label>
        <input
          className="dash-input"
          placeholder="e.g. Ramesh or 98765…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <p className="text-gray-400">Loading…</p>
      ) : (
        <div className="space-y-6">
          {groups.map((g) => {
            const rows = results[g.key] ?? [];
            return (
              <div key={g.key} className="dash-card">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold">
                    {g.label}{" "}
                    <span className="text-gray-500">({counts[g.key] ?? 0})</span>
                  </h3>
                  {!g.superAdminOnly && (
                    <Link href={`/dashboard/${g.key}`} className="text-[#ff5917] text-xs">
                      View all →
                    </Link>
                  )}
                </div>
                {rows.length === 0 ? (
                  <p className="text-gray-500 text-sm">
                    {debounced ? "No matches." : "None yet."}
                  </p>
                ) : (
                  <div className="divide-y divide-white/5">
                    {rows.map((p) => (
                      <Link
                        key={p._id}
                        href={g.href(p)}
                        className="flex items-center justify-between py-2 hover:bg-white/5 rounded px-1"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm">{personName(p)}</span>
                          <span className="text-xs text-gray-500">
                            {[personPhone(p), personEmail(p), p.village, p.designation]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        </span>
                        <span className="text-gray-500 text-xs shrink-0">View →</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </DashboardShell>
  );
}
