"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { useAuthStore } from "@/stores/auth-store";
import { fetchPaginatedApi } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/utils";
import styles from "@/components/account/account.module.css";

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
  }, [isAuthenticated, isInitialized, router]);

  return (
    <>
      <Breadcrumb title="My Orders" />
      <section className={styles.section}>
        <div className="container">
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <div>
                <h4 className={styles.cardTitle}>My Orders</h4>
                <p className={styles.cardSub}>All personal storefront orders and receipts</p>
              </div>
              <Link href="/account" className={styles.actionBtnOutline}>
                ← Back to Account
              </Link>
            </div>

            {loading ? (
              <div className={`${styles.skeletonBox} animate-pulse`} />
            ) : orders.length === 0 ? (
              <div className={styles.emptyState}>
                <p style={{ marginBottom: 14 }}>You haven&apos;t placed any orders yet.</p>
                <Link href="/shop" className={styles.actionBtnPrimary}>
                  Start Shopping →
                </Link>
              </div>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Order #</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Payment</th>
                      <th style={{ textAlign: "right" }}>Total</th>
                      <th style={{ textAlign: "right" }}>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o._id}>
                        <td className={styles.cellBold}>{o.orderNumber}</td>
                        <td>{formatDate(o.createdAt)}</td>
                        <td>
                          <span
                            className={`${styles.statusPill} ${
                              o.status === "delivered"
                                ? styles.statusSuccess
                                : o.status === "cancelled"
                                ? styles.statusNeutral
                                : styles.statusOrange
                            }`}
                          >
                            {o.status?.replace("_", " ")}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`${styles.statusPill} ${
                              o.paymentStatus === "paid" ? styles.statusSuccess : styles.statusWarning
                            }`}
                          >
                            {o.paymentStatus ?? "pending"}
                          </span>
                        </td>
                        <td className={styles.cellBold} style={{ textAlign: "right" }}>
                          {formatPrice(o.total ?? 0)}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <Link href={`/account/orders/${o._id}`} className={styles.actionBtnOutline}>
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
        </div>
      </section>
    </>
  );
}
