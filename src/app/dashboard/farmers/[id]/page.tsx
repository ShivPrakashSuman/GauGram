"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ResourceTable } from "@/components/dashboard/ResourceTable";
import { fetchApi } from "@/lib/api";
import type { ColumnDef } from "@tanstack/react-table";
import type { DashboardFarmer, MilkCollectionRow } from "@/lib/dashboard/entities";
import { formatDate, formatPrice } from "@/lib/utils";

interface LedgerResponse {
  farmer: DashboardFarmer;
  collections: MilkCollectionRow[];
  summary: {
    totalQty: number;
    totalAmount: number;
    pendingAmount: number;
    paidAmount: number;
  };
}

export default function FarmerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [ledger, setLedger] = useState<LedgerResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchApi<LedgerResponse>(`/milk-collection/farmer/${id}/ledger`);
      setLedger(data);
    } catch {
      setLedger(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const columns: ColumnDef<MilkCollectionRow, unknown>[] = [
    { accessorKey: "collectionNumber", header: "#" },
    {
      accessorKey: "collectionDate",
      header: "Date",
      cell: ({ getValue }) => (getValue() ? formatDate(getValue() as string) : "—"),
    },
    { accessorKey: "quantity", header: "Qty (L)" },
    { accessorKey: "fatPercentage", header: "Fat %" },
    { accessorKey: "snf", header: "SNF" },
    {
      accessorKey: "totalAmount",
      header: "Amount",
      cell: ({ getValue }) => formatPrice((getValue() as number) ?? 0),
    },
    {
      accessorKey: "isPaid",
      header: "Paid",
      cell: ({ getValue }) => ((getValue() as boolean) ? "Yes" : "No"),
    },
  ];

  if (loading) {
    return (
      <DashboardShell title="Farmer">
        <div className="dash-skeleton h-48 rounded-lg" />
      </DashboardShell>
    );
  }

  if (!ledger?.farmer) {
    return (
      <DashboardShell title="Farmer">
        <p className="text-gray-400">Farmer not found.</p>
      </DashboardShell>
    );
  }

  const f = ledger.farmer;

  return (
    <DashboardShell title={f.name}>
      <div className="flex flex-wrap gap-3 mb-4">
        <Link href="/dashboard/farmers" className="text-sm text-gray-400 hover:text-[#ff5917]">
          ← Farmers
        </Link>
        <Link href={`/dashboard/farmers/${id}/edit`} className="dash-btn-ghost text-sm">
          Edit
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-4 mb-6">
        <div className="dash-card">
          <p className="text-xs text-gray-500">Total milk (L)</p>
          <p className="text-xl font-semibold">{ledger.summary.totalQty?.toFixed(1) ?? 0}</p>
        </div>
        <div className="dash-card">
          <p className="text-xs text-gray-500">Total amount</p>
          <p className="text-xl font-semibold">{formatPrice(ledger.summary.totalAmount ?? 0)}</p>
        </div>
        <div className="dash-card">
          <p className="text-xs text-gray-500">Pending</p>
          <p className="text-xl font-semibold text-yellow-400">
            {formatPrice(ledger.summary.pendingAmount ?? 0)}
          </p>
        </div>
        <div className="dash-card">
          <p className="text-xs text-gray-500">Balance</p>
          <p className="text-xl font-semibold">{formatPrice(f.balance ?? 0)}</p>
        </div>
      </div>
      <h3 className="font-semibold mb-3">Milk collection history</h3>
      <ResourceTable data={ledger.collections} columns={columns} emptyMessage="No collections yet." />
    </DashboardShell>
  );
}
