"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { useAuthStore } from "@/stores/auth-store";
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

export default function MyOrdersPage() {
  const { isAuthenticated, isInitialized } = useAuthStore();
  const router = useRouter();
  const [orders, setOrders] = useState<MyOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Same as the order detail page: the session is still loading on the first
    // render, so redirecting before it settles logs the customer out of their
    // own order list.
    if (!isInitialized) return;
    if (!isAuthenticated) {
      router.push("/login?redirect=/account/orders");
      return;
    }
    (async () => {
      try {
        const { items } = await fetchPaginatedApi<MyOrder>("/orders", { limit: 50, sortOrder: "desc" });
        setOrders(items);
      } catch {
        setOrders([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [isAuthenticated, isInitialized, router]);

  return (
    <>
      <Breadcrumb title="My Orders" />
      <section className="bd-py-default">
        <div className="container">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h4 className="mb-0">My Orders</h4>
            <Link href="/account" className="btn btn-outline-secondary btn-sm">
              ← Account
            </Link>
          </div>

          {loading ? (
            <p className="text-muted">Loading…</p>
          ) : orders.length === 0 ? (
            <div className="text-center py-5">
              <p className="text-muted">You haven&apos;t placed any orders yet.</p>
              <Link href="/shop" className="btn btn-primary mt-2">
                Start shopping
              </Link>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Payment</th>
                    <th className="text-end">Total</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o._id}>
                      <td className="fw-medium">{o.orderNumber}</td>
                      <td>{formatDate(o.createdAt)}</td>
                      <td>{o.status}</td>
                      <td className="text-capitalize">{o.paymentStatus ?? "—"}</td>
                      <td className="text-end">{formatPrice(o.total ?? 0)}</td>
                      <td className="text-end">
                        <Link href={`/account/orders/${o._id}`} className="btn btn-sm btn-outline-primary">
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
