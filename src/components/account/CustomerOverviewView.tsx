"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchApi, fetchPaginatedApi } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/utils";
import styles from "./account.module.css";

interface MyOrder {
  _id: string;
  orderNumber: string;
  status: string;
  paymentStatus?: string;
  total?: number;
  createdAt: string;
}

interface KhataSummary {
  customer?: { name?: string; phone?: string };
  summary?: {
    outstanding: number;
    currentMonthBilled: number;
    currentMonthPaid: number;
    currentMonthDue: number;
    totalBilled: number;
    totalPaid: number;
  };
}

export function CustomerOverviewView() {
  const [orders, setOrders] = useState<MyOrder[]>([]);
  const [totalOrders, setTotalOrders] = useState<number>(0);
  const [khata, setKhata] = useState<KhataSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      const [ordersRes, khataRes] = await Promise.allSettled([
        fetchPaginatedApi<MyOrder>("/orders", {
          mine: "true",
          limit: 6,
          sortOrder: "desc",
        }),
        fetchApi<KhataSummary>("/customer-ledger/me"),
      ]);

      if (!active) return;

      if (ordersRes.status === "fulfilled") {
        setOrders(ordersRes.value.items);
        setTotalOrders(ordersRes.value.pagination?.total ?? ordersRes.value.items.length);
      }
      if (khataRes.status === "fulfilled") {
        setKhata(khataRes.value);
      }
      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className={styles.stack}>
        <div className={styles.kpiGrid3}>
          {[1, 2, 3].map((i) => (
            <div key={i} className={`${styles.skeletonBox} animate-pulse`} />
          ))}
        </div>
        <div className={`${styles.skeletonBox} animate-pulse`} style={{ minHeight: 220 }} />
      </div>
    );
  }

  const outstanding = khata?.summary?.outstanding ?? 0;
  const currentBilled = khata?.summary?.currentMonthBilled ?? 0;

  return (
    <div className={styles.stack}>
      {/* KPI Cards */}
      <div className={styles.kpiGrid3}>
        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>Total Store Orders</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconBlue}`}>
              <i className="fa-solid fa-bag-shopping" aria-hidden="true" />
            </span>
          </div>
          <div className={styles.kpiValue}>{totalOrders}</div>
          <div className={styles.kpiSub}>
            <Link href="/account/orders" className="text-[#ff5917] text-decoration-none fw-semibold">
              View all orders →
            </Link>
          </div>
        </div>

        <div className={`${styles.kpiCard} ${styles.kpiCardHighlight}`}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>Monthly Khata Due</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconOrange}`}>
              <i className="fa-solid fa-book-open" aria-hidden="true" />
            </span>
          </div>
          <div className={`${styles.kpiValue} ${styles.kpiValueOrange}`}>
            {khata?.summary ? formatPrice(outstanding) : "—"}
          </div>
          <div className={styles.kpiSub}>
            <Link href="/account/khata" className="text-[#ff5917] text-decoration-none fw-semibold">
              {khata?.summary ? "Open monthly khata →" : "Check monthly delivery account →"}
            </Link>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>This Month Billed</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconGreen}`}>
              <i className="fa-solid fa-receipt" aria-hidden="true" />
            </span>
          </div>
          <div className={styles.kpiValue}>
            {khata?.summary ? formatPrice(currentBilled) : "—"}
          </div>
          <div className={styles.kpiSub}>
            {khata?.summary
              ? `${formatPrice(khata.summary.currentMonthPaid)} paid this month`
              : "Daily milk subscription ledger"}
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h4 className={styles.cardTitle}>Recent Orders</h4>
            <p className={styles.cardSub}>Track your fresh dairy, bakery, and sweets orders</p>
          </div>
          <div className={styles.heroActions}>
            <Link href="/account/orders" className={styles.actionBtnOutline}>
              All Orders
            </Link>
            <Link href="/shop" className={styles.actionBtnPrimary}>
              Order Fresh →
            </Link>
          </div>
        </div>

        {orders.length === 0 ? (
          <div className={styles.emptyState}>
            <p style={{ marginBottom: 14 }}>You haven&apos;t placed an online order yet.</p>
            <Link href="/shop" className={styles.actionBtnPrimary}>
              Browse Products →
            </Link>
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Payment</th>
                  <th style={{ textAlign: "right" }}>Details</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o._id}>
                    <td className={styles.cellBold}>
                      <Link href={`/account/orders/${o._id}`} className="text-[#ff5917] text-decoration-none">
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td>{formatDate(o.createdAt)}</td>
                    <td className={styles.cellBold}>{o.total != null ? formatPrice(o.total) : "—"}</td>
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
                        {o.paymentStatus || "pending"}
                      </span>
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
  );
}
