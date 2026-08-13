"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { fetchPaginatedApi } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/utils";

interface MyOrder {
  _id: string;
  orderNumber: string;
  status: string;
  paymentStatus?: string;
  total?: number;
  createdAt: string;
}

export default function MyPurchasesPage() {
  const [orders, setOrders] = useState<MyOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { items } = await fetchPaginatedApi<MyOrder>("/orders", {
          mine: "true",
          limit: 50,
          sortOrder: "desc",
        });
        setOrders(items);
      } catch {
        setOrders([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <DashboardShell title="My Purchases">
      <div className="dash-card mb-4">
        <p className="text-sm text-gray-400">
          Orders you placed for yourself from the shop.{" "}
          <Link href="/shop" className="text-[#ff5917]">
            Buy something →
          </Link>
        </p>
      </div>
      {loading ? (
        <p className="text-gray-400">Loading…</p>
      ) : orders.length === 0 ? (
        <p className="text-gray-400">You haven&apos;t placed any personal orders yet.</p>
      ) : (
        <div className="dash-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-400 text-left border-b border-white/10">
                <th className="py-2">Order</th>
                <th>Date</th>
                <th>Status</th>
                <th>Payment</th>
                <th className="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id} className="border-b border-white/5">
                  <td className="py-2 font-medium">{o.orderNumber}</td>
                  <td>{formatDate(o.createdAt)}</td>
                  <td>{o.status}</td>
                  <td className="capitalize">{o.paymentStatus ?? "—"}</td>
                  <td className="text-right">{formatPrice(o.total ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}
