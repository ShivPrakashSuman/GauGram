"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { AccountProfilePanel } from "@/components/account/AccountProfilePanel";
import { FarmerRecordsView } from "@/components/account/FarmerRecordsView";
import { EmployeeRecordsView } from "@/components/account/EmployeeRecordsView";
import { CustomerOverviewView } from "@/components/account/CustomerOverviewView";
import { AccountNotificationsView } from "@/components/account/AccountNotificationsView";
import { fetchApi } from "@/lib/api";
import { isStaffRole } from "@/lib/auth-redirect";
import { displayEmail } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import styles from "@/components/account/account.module.css";

type TabId = "records" | "orders" | "notifications" | "profile";

function initialsOf(name?: string | null) {
  const parts = String(name ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "GG";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

export default function AccountPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, logout } = useAuthStore();
  const [activeTab, setActiveTab] = useState<TabId>("records");
  const [unreadCount, setUnreadCount] = useState<number>(0);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login?redirect=/account");
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    fetchApi<unknown[]>("/notifications", { unread: "true" })
      .then((list) => {
        if (active && Array.isArray(list)) setUnreadCount(list.length);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  if (isLoading || !user) {
    return (
      <>
        <Breadcrumb title="My Account" />
        <section className={styles.section}>
          <div className="container">
            <div className={styles.card}>
              <div className={styles.emptyState}>
                <span className="text-[#ff5917] fw-semibold">Loading your account…</span>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }

  const role = user.role || "customer";
  const isFarmer = role === "farmer";
  const isEmployee = role === "employee";
  const isAdmin = isStaffRole(role);
  const cleanEmail = displayEmail(user.email);

  const roleLabel =
    role === "super_admin"
      ? "Super Admin"
      : role === "admin"
      ? "Admin"
      : role === "farmer"
      ? "Farmer Partner"
      : role === "employee"
      ? "Employee"
      : "Customer";

  const tabs: { id: TabId; label: string; icon: string; badge?: number }[] = isFarmer
    ? [
        { id: "records", label: "My Milk & Payments", icon: "fa-solid fa-cow" },
        { id: "orders", label: "Orders & Khata", icon: "fa-solid fa-bag-shopping" },
        {
          id: "notifications",
          label: "Notifications",
          icon: "fa-regular fa-bell",
          badge: unreadCount > 0 ? unreadCount : undefined,
        },
        { id: "profile", label: "Profile & Security", icon: "fa-regular fa-user" },
      ]
    : isEmployee
    ? [
        { id: "records", label: "My Work & Purchases", icon: "fa-solid fa-id-badge" },
        {
          id: "notifications",
          label: "Notifications",
          icon: "fa-regular fa-bell",
          badge: unreadCount > 0 ? unreadCount : undefined,
        },
        { id: "profile", label: "Profile & Security", icon: "fa-regular fa-user" },
      ]
    : [
        { id: "records", label: "Overview & Orders", icon: "fa-solid fa-bag-shopping" },
        {
          id: "notifications",
          label: "Notifications",
          icon: "fa-regular fa-bell",
          badge: unreadCount > 0 ? unreadCount : undefined,
        },
        { id: "profile", label: "Profile & Security", icon: "fa-regular fa-user" },
      ];

  return (
    <>
      <Breadcrumb title="My Account" />
      <section className={styles.section}>
        <div className="container">
          {/* Hero Summary Banner */}
          <div className={styles.hero}>
            <div className={styles.heroGlow} aria-hidden="true" />
            <div className={styles.heroInner}>
              <div className={styles.heroIdentity}>
                <div className={styles.avatar} aria-hidden="true">
                  {initialsOf(user.name)}
                </div>
                <div>
                  <div className={styles.heroTitleRow}>
                    <h3 className={styles.heroTitle}>Hello, {user.name}</h3>
                    <span className={styles.rolePill}>
                      <i
                        className={
                          isFarmer
                            ? "fa-solid fa-cow"
                            : isEmployee
                            ? "fa-solid fa-id-badge"
                            : "fa-solid fa-sparkles"
                        }
                        aria-hidden="true"
                      />
                      {roleLabel}
                    </span>
                  </div>
                  <div className={styles.heroMeta}>
                    {cleanEmail && (
                      <span className={styles.heroMetaItem}>
                        <i className="fa-regular fa-envelope" aria-hidden="true" />
                        {cleanEmail}
                      </span>
                    )}
                    {user.phone && (
                      <span className={styles.heroMetaItem}>
                        <i className="fa-solid fa-phone" aria-hidden="true" />
                        {user.phone}
                      </span>
                    )}
                    {!cleanEmail && !user.phone && (
                      <span>Signed in to your GauGram account</span>
                    )}
                  </div>
                </div>
              </div>

              <div className={styles.heroActions}>
                {isAdmin && (
                  <Link href="/dashboard" className={styles.actionBtnPrimary}>
                    <i className="fa-solid fa-gauge-high" aria-hidden="true" />
                    Admin Dashboard
                  </Link>
                )}
                {!isEmployee && (
                  <>
                    <Link href="/account/orders" className={styles.actionBtnPrimary}>
                      My Orders
                    </Link>
                    <Link href="/account/khata" className={styles.actionBtnPrimary}>
                      Monthly Account
                    </Link>
                  </>
                )}
                <Link href="/track-order" className={styles.actionBtnOutline}>
                  Track Order
                </Link>
                <Link href="/wishlist" className={styles.actionBtnOutline}>
                  Wishlist
                </Link>
                <button
                  type="button"
                  className={styles.actionBtnGhost}
                  onClick={() => logout().then(() => router.push("/"))}
                >
                  <i className="fa-solid fa-right-from-bracket" aria-hidden="true" />
                  Logout
                </button>
              </div>
            </div>
          </div>

          {/* Role-Aware Tab Navigation */}
          <div className={styles.tabBar} role="tablist" aria-label="Account sections">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`${styles.tabBtn} ${active ? styles.tabBtnActive : ""}`}
                >
                  <i className={tab.icon} aria-hidden="true" />
                  <span>{tab.label}</span>
                  {tab.badge != null && (
                    <span className={styles.tabBadge}>{tab.badge}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Tab Content */}
          {activeTab === "records" && (
            <>
              {isFarmer ? (
                <FarmerRecordsView />
              ) : isEmployee ? (
                <EmployeeRecordsView />
              ) : (
                <CustomerOverviewView />
              )}
            </>
          )}

          {activeTab === "orders" && isFarmer && <CustomerOverviewView />}

          {activeTab === "notifications" && (
            <AccountNotificationsView onUnreadCountChange={setUnreadCount} />
          )}

          {activeTab === "profile" && <AccountProfilePanel />}
        </div>
      </section>
    </>
  );
}
