"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchApi } from "@/lib/api";
import { isFixedEntry, rateLabel } from "@/lib/dashboard/milk-columns";
import type { FarmerLedger } from "@/lib/dashboard/entities";
import { formatDate, formatPrice, getApiErrorMessage } from "@/lib/utils";
import styles from "./account.module.css";

interface FarmerProfile {
  farmerCode?: string;
  name?: string;
  phone?: string;
  village?: string;
  defaultFatRate?: number;
  bankAccount?: string;
  ifsc?: string;
  status?: string;
}

type FarmerSubTab = "monthly" | "collections" | "payments";
type SessionFilter = "all" | "morning" | "evening";

function maskAccount(account?: string) {
  if (!account) return "";
  const clean = account.trim();
  if (clean.length <= 4) return clean;
  return `•••• ${clean.slice(-4)}`;
}

export function FarmerRecordsView() {
  const [ledger, setLedger] = useState<FarmerLedger | null>(null);
  const [profile, setProfile] = useState<FarmerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<FarmerSubTab>("monthly");
  const [sessionFilter, setSessionFilter] = useState<SessionFilter>("all");
  const [monthFilter, setMonthFilter] = useState<string>("all");
  const [visibleLimit, setVisibleLimit] = useState<number>(15);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [ledgerRes, profileRes] = await Promise.allSettled([
      fetchApi<FarmerLedger>("/milk-collection/me/ledger"),
      fetchApi<FarmerProfile>("/farmers/me"),
    ]);

    if (ledgerRes.status === "fulfilled") {
      setLedger(ledgerRes.value);
    } else {
      setLedger(null);
      setError(getApiErrorMessage(ledgerRes.reason, "Could not load your milk ledger"));
    }

    if (profileRes.status === "fulfilled") {
      setProfile(profileRes.value);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const [ledgerRes, profileRes] = await Promise.allSettled([
        fetchApi<FarmerLedger>("/milk-collection/me/ledger"),
        fetchApi<FarmerProfile>("/farmers/me"),
      ]);
      if (!active) return;
      if (ledgerRes.status === "fulfilled") {
        setLedger(ledgerRes.value);
        setError(null);
      } else {
        setLedger(null);
        setError(getApiErrorMessage(ledgerRes.reason, "Could not load your milk ledger"));
      }
      if (profileRes.status === "fulfilled") {
        setProfile(profileRes.value);
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const filteredCollections = useMemo(() => {
    const all = ledger?.collections ?? [];
    return all.filter((c) => {
      if (sessionFilter !== "all" && (c.session ?? "").toLowerCase() !== sessionFilter) {
        return false;
      }
      if (monthFilter !== "all" && c.collectionDate) {
        const d = new Date(c.collectionDate);
        const mk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        if (mk !== monthFilter) return false;
      }
      return true;
    });
  }, [ledger?.collections, sessionFilter, monthFilter]);

  if (loading) {
    return (
      <div className={styles.stack}>
        <div className={styles.kpiGrid4}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className={`${styles.skeletonBox} animate-pulse`} />
          ))}
        </div>
        <div className={`${styles.skeletonBox} animate-pulse`} style={{ minHeight: 260 }} />
      </div>
    );
  }

  if (error || !ledger) {
    return (
      <div className={styles.card}>
        <div className={styles.emptyState}>
          <i className="fa-solid fa-cow text-3xl text-[#ff5917] mb-3 d-block" aria-hidden="true" />
          <h4 className={styles.cardTitle}>Your milk ledger is not linked yet</h4>
          <p className={styles.cardSub} style={{ marginTop: 8, marginBottom: 18 }}>
            {error || "Please contact the GauGram dairy admin if your farmer record needs linking."}
          </p>
          <button type="button" onClick={load} className={styles.actionBtnPrimary}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const { farmer, months, currentMonth, previousDue, summary, collections, payments } = ledger;
  const shownCollections = filteredCollections.slice(0, visibleLimit);
  const hasFixed = collections.some(isFixedEntry);
  const hasFat = collections.length === 0 || collections.some((c) => !isFixedEntry(c));

  return (
    <div className={styles.stack}>
      {/* Dairy Partner Identity Strip */}
      <div className={styles.card}>
        <div className={styles.partnerFlex}>
          <div>
            <span className={styles.eyebrow}>Dairy Partner Profile</span>
            <h4 className={styles.partnerName}>
              {profile?.name || farmer.name}
              {(profile?.farmerCode || farmer.farmerCode) && (
                <span className={styles.partnerCode}>
                  {" "}
                  · {profile?.farmerCode || farmer.farmerCode}
                </span>
              )}
            </h4>
          </div>

          <div className={styles.chipsWrap}>
            {profile?.village && (
              <div className={styles.infoChip}>
                <span className={styles.infoChipIcon}>
                  <i className="fa-solid fa-location-dot" aria-hidden="true" />
                </span>
                <div>
                  <span className={styles.infoChipLabel}>Village</span>
                  <span className={styles.infoChipValue}>{profile.village}</span>
                </div>
              </div>
            )}
            {profile?.phone && (
              <div className={styles.infoChip}>
                <span className={styles.infoChipIcon}>
                  <i className="fa-solid fa-phone" aria-hidden="true" />
                </span>
                <div>
                  <span className={styles.infoChipLabel}>Phone</span>
                  <span className={styles.infoChipValue}>{profile.phone}</span>
                </div>
              </div>
            )}
            {profile?.defaultFatRate != null && profile.defaultFatRate > 0 && (
              <div className={styles.infoChip}>
                <span className={styles.infoChipIcon}>
                  <i className="fa-solid fa-droplet" aria-hidden="true" />
                </span>
                <div>
                  <span className={styles.infoChipLabel}>Default Rate</span>
                  <span className={styles.infoChipValue}>
                    {formatPrice(profile.defaultFatRate)}/FAT
                  </span>
                </div>
              </div>
            )}
            {profile?.bankAccount && (
              <div className={styles.infoChip}>
                <span className={styles.infoChipIcon}>
                  <i className="fa-solid fa-building-columns" aria-hidden="true" />
                </span>
                <div>
                  <span className={styles.infoChipLabel}>Bank</span>
                  <span className={styles.infoChipValue}>
                    {maskAccount(profile.bankAccount)}
                    {profile.ifsc ? ` (${profile.ifsc})` : ""}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4 Sweet KPI Summary Cards */}
      <div className={styles.kpiGrid4}>
        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>Previous Months Due</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconAmber}`}>
              <i className="fa-solid fa-clock-rotate-left" aria-hidden="true" />
            </span>
          </div>
          <div className={`${styles.kpiValue} ${previousDue > 0 ? styles.kpiValueAmber : ""}`}>
            {formatPrice(previousDue)}
          </div>
          <div className={styles.kpiSub}>Carried forward balance</div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>{currentMonth.label} — Milk</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconBlue}`}>
              <i className="fa-solid fa-bucket" aria-hidden="true" />
            </span>
          </div>
          <div className={styles.kpiValue}>{formatPrice(currentMonth.earned)}</div>
          <div className={styles.kpiSub}>{currentMonth.quantity.toFixed(1)} L supplied</div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>{currentMonth.label} — Received</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconGreen}`}>
              <i className="fa-solid fa-indian-rupee-sign" aria-hidden="true" />
            </span>
          </div>
          <div className={`${styles.kpiValue} ${styles.kpiValueGreen}`}>
            {formatPrice(currentMonth.paid)}
          </div>
          <div className={styles.kpiSub}>
            {currentMonth.due > 0 ? `${formatPrice(currentMonth.due)} still due` : "Month settled"}
          </div>
        </div>

        <div className={`${styles.kpiCard} ${styles.kpiCardHighlight}`}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>Total Outstanding</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconOrange}`}>
              <i className="fa-solid fa-wallet" aria-hidden="true" />
            </span>
          </div>
          <div className={`${styles.kpiValue} ${styles.kpiValueOrange}`}>
            {formatPrice(summary.pendingAmount)}
          </div>
          <div className={styles.kpiSub}>
            {formatPrice(summary.totalAmount)} earned · {formatPrice(summary.paidAmount)} received
          </div>
        </div>
      </div>

      {/* Sub-Tabs Navigation for Clean Separated Records */}
      <div className={styles.subTabsRow}>
        <div className={styles.subTabs} role="tablist" aria-label="Milk and payment sections">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "monthly"}
            onClick={() => setSubTab("monthly")}
            className={`${styles.subTabBtn} ${subTab === "monthly" ? styles.subTabBtnActive : ""}`}
          >
            <i className="fa-regular fa-calendar" aria-hidden="true" />
            <span>Monthly Summary</span>
            <span className={styles.subTabCount}>{months.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subTab === "collections"}
            onClick={() => setSubTab("collections")}
            className={`${styles.subTabBtn} ${subTab === "collections" ? styles.subTabBtnActive : ""}`}
          >
            <i className="fa-solid fa-bottle-droplet" aria-hidden="true" />
            <span>Milk Collection</span>
            <span className={styles.subTabCount}>{collections.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subTab === "payments"}
            onClick={() => setSubTab("payments")}
            className={`${styles.subTabBtn} ${subTab === "payments" ? styles.subTabBtnActive : ""}`}
          >
            <i className="fa-solid fa-hand-holding-dollar" aria-hidden="true" />
            <span>Payments Received</span>
            <span className={styles.subTabCount}>{payments.length}</span>
          </button>
        </div>
      </div>

      {/* Sub-tab 1: Monthly Summary */}
      {subTab === "monthly" && (
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h4 className={styles.cardTitle}>Month by Month Summary</h4>
              <p className={styles.cardSub}>Your monthly milk quantity, total value, payouts, and pending balance</p>
            </div>
            <button
              type="button"
              onClick={() => setSubTab("collections")}
              className={styles.actionBtnOutline}
            >
              View All {collections.length} Milk Entries →
            </button>
          </div>
          {months.length === 0 ? (
            <div className={styles.emptyState}>No milk supplied yet.</div>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Qty (L)</th>
                    <th>Milk Value</th>
                    <th>Received</th>
                    <th>Due Balance</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {months.map((m) => (
                    <tr key={m.monthKey}>
                      <td className={styles.cellBold}>{m.label}</td>
                      <td>{m.quantity.toFixed(1)} L</td>
                      <td className={styles.cellBold}>{formatPrice(m.earned)}</td>
                      <td className={styles.cellGreen}>{formatPrice(m.paid)}</td>
                      <td className={styles.cellBold}>{formatPrice(m.due)}</td>
                      <td>
                        <span
                          className={`${styles.statusPill} ${
                            m.due <= 0
                              ? styles.statusSuccess
                              : m.paid > 0
                              ? styles.statusOrange
                              : styles.statusWarning
                          }`}
                        >
                          {m.due <= 0 ? "Settled" : m.paid > 0 ? "Partial" : "Due"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Sub-tab 2: Milk Collection Records with Filters & Clean Paging */}
      {subTab === "collections" && (
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h4 className={styles.cardTitle}>Milk Collection Records</h4>
              <p className={styles.cardSub}>
                Showing {shownCollections.length} of {filteredCollections.length} milk collection entries
              </p>
            </div>

            <div className={styles.filterBar}>
              <div className={styles.filterPillGroup}>
                {(["all", "morning", "evening"] as SessionFilter[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setSessionFilter(s);
                      setVisibleLimit(15);
                    }}
                    className={`${styles.filterPill} ${
                      sessionFilter === s ? styles.filterPillActive : ""
                    }`}
                  >
                    {s === "all" ? "All" : s === "morning" ? "Morning" : "Evening"}
                  </button>
                ))}
              </div>

              <select
                aria-label="Filter by month"
                className={styles.monthSelect}
                value={monthFilter}
                onChange={(e) => {
                  setMonthFilter(e.target.value);
                  setVisibleLimit(15);
                }}
              >
                <option value="all">All Months</option>
                {months.map((m) => (
                  <option key={m.monthKey} value={m.monthKey}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredCollections.length === 0 ? (
            <div className={styles.emptyState}>No milk collection entries match this filter.</div>
          ) : (
            <>
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Session</th>
                      {hasFat && hasFixed && <th>Type</th>}
                      <th>Qty (L)</th>
                      {hasFat && <th>FAT %</th>}
                      {hasFat && <th>SNF</th>}
                      <th>Rate</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shownCollections.map((c) => {
                      const fixed = isFixedEntry(c);
                      return (
                        <tr key={c._id}>
                          <td className="whitespace-nowrap">
                            {c.collectionDate ? formatDate(c.collectionDate) : "—"}
                          </td>
                          <td>
                            <span className={`${styles.statusPill} ${styles.statusNeutral}`}>
                              {c.session ?? "—"}
                            </span>
                          </td>
                          {hasFat && hasFixed && <td>{fixed ? "Fixed" : "FAT/SNF"}</td>}
                          <td className={styles.cellBold}>{(c.quantity ?? 0).toFixed(1)} L</td>
                          {hasFat && <td>{fixed ? "—" : (c.fatPercentage ?? "—")}</td>}
                          {hasFat && <td>{fixed ? "—" : (c.snf ?? "—")}</td>}
                          <td>{rateLabel(c)}</td>
                          <td className={styles.cellBold}>
                            {c.totalAmount ? formatPrice(c.totalAmount) : "—"}
                          </td>
                          <td>
                            <span
                              className={`${styles.statusPill} ${
                                c.isPaid ? styles.statusSuccess : styles.statusWarning
                              }`}
                            >
                              {c.isPaid ? "Paid" : "Pending"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {filteredCollections.length > visibleLimit && (
                <div className={styles.showMoreWrap}>
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((n) => n + 20)}
                    className={styles.actionBtnOutline}
                  >
                    Load More Records ({filteredCollections.length - visibleLimit} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Sub-tab 3: Payments Received */}
      {subTab === "payments" && (
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h4 className={styles.cardTitle}>Payments Received</h4>
              <p className={styles.cardSub}>All settled payouts credited to your dairy account</p>
            </div>
          </div>

          {payments.length === 0 ? (
            <div className={styles.emptyState}>No payments received yet.</div>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Settled Against</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p._id}>
                      <td className="whitespace-nowrap">{formatDate(p.paidAt)}</td>
                      <td className={styles.cellGreen}>{formatPrice(p.amount)}</td>
                      <td>
                        <span className={`${styles.statusPill} ${styles.statusNeutral}`}>
                          {p.method ?? "cash"}
                        </span>
                      </td>
                      <td className={styles.cellMuted}>
                        {(p.allocations ?? [])
                          .map(
                            (a) =>
                              `${months.find((m) => m.monthKey === a.monthKey)?.label ?? a.monthKey} ${formatPrice(a.amount)}`
                          )
                          .join(", ") || p.reference || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
