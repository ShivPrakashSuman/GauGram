"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchApi, fetchPaginatedApi } from "@/lib/api";
import { displayEmail, formatDate, formatPrice, getApiErrorMessage } from "@/lib/utils";
import styles from "./account.module.css";

interface EmployeeMe {
  employeeCode?: string;
  department?: string;
  designation?: string;
  salary?: number;
  joinDate?: string;
  status?: string;
  user?: { name?: string; email?: string; phone?: string };
}

interface MyOrder {
  _id: string;
  orderNumber: string;
  status: string;
  paymentStatus?: string;
  total?: number;
  createdAt: string;
}

export function EmployeeRecordsView() {
  const [emp, setEmp] = useState<EmployeeMe | null>(null);
  const [orders, setOrders] = useState<MyOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [empError, setEmpError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const [empRes, ordersRes] = await Promise.allSettled([
        fetchApi<EmployeeMe>("/employees/me"),
        fetchPaginatedApi<MyOrder>("/orders", {
          mine: "true",
          limit: 50,
          sortOrder: "desc",
        }),
      ]);
      if (!active) return;
      if (empRes.status === "fulfilled") {
        setEmp(empRes.value);
        setEmpError(null);
      } else {
        setEmp(null);
        setEmpError(getApiErrorMessage(empRes.reason, "Your employee profile is not linked yet."));
      }
      setOrders(ordersRes.status === "fulfilled" ? ordersRes.value.items : []);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className={styles.stack}>
        <div className={styles.kpiGrid4}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className={`${styles.skeletonBox} animate-pulse`} />
          ))}
        </div>
        <div className={`${styles.skeletonBox} animate-pulse`} style={{ minHeight: 220 }} />
      </div>
    );
  }

  const email = displayEmail(emp?.user?.email);

  return (
    <div className={styles.stack}>
      {emp ? (
        <>
          <div className={styles.card}>
            <div className={styles.partnerFlex}>
              <div>
                <span className={styles.eyebrow}>Team Member Profile</span>
                <h4 className={styles.partnerName}>
                  {emp.user?.name || "Employee"}
                  {emp.employeeCode && (
                    <span className={styles.partnerCode}> · {emp.employeeCode}</span>
                  )}
                </h4>
              </div>
              <div className={styles.chipsWrap}>
                {emp.user?.phone && (
                  <div className={styles.infoChip}>
                    <span className={styles.infoChipIcon}>
                      <i className="fa-solid fa-phone" aria-hidden="true" />
                    </span>
                    <div>
                      <span className={styles.infoChipLabel}>Phone</span>
                      <span className={styles.infoChipValue}>{emp.user.phone}</span>
                    </div>
                  </div>
                )}
                {email && (
                  <div className={styles.infoChip}>
                    <span className={styles.infoChipIcon}>
                      <i className="fa-regular fa-envelope" aria-hidden="true" />
                    </span>
                    <div>
                      <span className={styles.infoChipLabel}>Email</span>
                      <span className={styles.infoChipValue}>{email}</span>
                    </div>
                  </div>
                )}
                <div className={styles.infoChip}>
                  <span className={styles.infoChipIcon}>
                    <i className="fa-solid fa-circle-check" aria-hidden="true" />
                  </span>
                  <div>
                    <span className={styles.infoChipLabel}>Status</span>
                    <span className={`${styles.infoChipValue} text-capitalize`}>
                      {emp.status || "active"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.kpiGrid4}>
            <div className={styles.kpiCard}>
              <div className={styles.kpiTop}>
                <span className={styles.kpiLabel}>Employee Code</span>
                <span className={`${styles.kpiIcon} ${styles.kpiIconOrange}`}>
                  <i className="fa-solid fa-id-card" aria-hidden="true" />
                </span>
              </div>
              <div className={`${styles.kpiValue} ${styles.kpiValueOrange}`}>
                {emp.employeeCode || "—"}
              </div>
              <div className={styles.kpiSub}>Staff identifier</div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiTop}>
                <span className={styles.kpiLabel}>Department</span>
                <span className={`${styles.kpiIcon} ${styles.kpiIconBlue}`}>
                  <i className="fa-solid fa-briefcase" aria-hidden="true" />
                </span>
              </div>
              <div className={`${styles.kpiValue} text-capitalize`}>{emp.department || "—"}</div>
              <div className={styles.kpiSub}>{emp.designation || "Team member"}</div>
            </div>

            <div className={`${styles.kpiCard} ${styles.kpiCardHighlight}`}>
              <div className={styles.kpiTop}>
                <span className={styles.kpiLabel}>Monthly Salary</span>
                <span className={`${styles.kpiIcon} ${styles.kpiIconGreen}`}>
                  <i className="fa-solid fa-indian-rupee-sign" aria-hidden="true" />
                </span>
              </div>
              <div className={`${styles.kpiValue} ${styles.kpiValueGreen}`}>
                {emp.salary != null ? formatPrice(emp.salary) : "—"}
              </div>
              <div className={styles.kpiSub}>Registered pay structure</div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiTop}>
                <span className={styles.kpiLabel}>Joined On</span>
                <span className={`${styles.kpiIcon} ${styles.kpiIconAmber}`}>
                  <i className="fa-regular fa-calendar-check" aria-hidden="true" />
                </span>
              </div>
              <div className={styles.kpiValue}>
                {emp.joinDate ? formatDate(emp.joinDate) : "—"}
              </div>
              <div className={styles.kpiSub}>
                Status: <span className="text-capitalize">{emp.status || "active"}</span>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className={styles.card}>
          <div className={styles.emptyState}>
            {empError || "Your employee record is not available yet. Please contact your admin."}
          </div>
        </div>
      )}

      {/* Personal Purchases */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h4 className={styles.cardTitle}>My Personal Purchases</h4>
            <p className={styles.cardSub}>Orders you placed for yourself from the GauGram shop</p>
          </div>
          <Link href="/shop" className={styles.actionBtnPrimary}>
            Shop Products →
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className={styles.emptyState}>You have not placed any personal orders yet.</div>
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
