"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { fetchApi, patchApi, postApi } from "@/lib/api";
import type { DashboardNotification } from "@/lib/dashboard/entities";
import { formatDate, getApiErrorMessage } from "@/lib/utils";
import styles from "./account.module.css";

type Reply = { message: string; userName?: string; createdAt?: string };

export function AccountNotificationsView({
  onUnreadCountChange,
}: {
  onUnreadCountChange?: (count: number) => void;
}) {
  const [rows, setRows] = useState<DashboardNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);

  const fetchNotifications = useCallback(
    async (onlyUnread: boolean) => {
      const data = await fetchApi<DashboardNotification[]>(
        "/notifications",
        onlyUnread ? { unread: "true" } : undefined
      );
      const list = Array.isArray(data) ? data : [];
      setRows(list);
      if (!onlyUnread && onUnreadCountChange) {
        onUnreadCountChange(list.filter((n) => !n.isRead).length);
      }
    },
    [onUnreadCountChange]
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      await fetchNotifications(unreadOnly);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [fetchNotifications, unreadOnly]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await fetchApi<DashboardNotification[]>(
          "/notifications",
          unreadOnly ? { unread: "true" } : undefined
        );
        if (!active) return;
        const list = Array.isArray(data) ? data : [];
        setRows(list);
        if (!unreadOnly && onUnreadCountChange) {
          onUnreadCountChange(list.filter((n) => !n.isRead).length);
        }
      } catch {
        if (active) setRows([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [unreadOnly, onUnreadCountChange]);

  async function toggleRead(id: string, read: boolean) {
    try {
      await patchApi(`/notifications/${id}/${read ? "read" : "unread"}`, {});
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  async function sendReply(id: string) {
    if (!replyText.trim()) return;
    setReplying(true);
    try {
      await postApi(`/notifications/${id}/reply`, { message: replyText.trim() });
      toast.success("Reply sent");
      setReplyText("");
      setActiveReplyId(null);
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setReplying(false);
    }
  }

  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <div>
          <h4 className={styles.cardTitle}>Notifications & Updates</h4>
          <p className={styles.cardSub}>Payout updates, account alerts, and messages from GauGram</p>
        </div>
        <label className="d-inline-flex align-items-center gap-2 text-sm fw-semibold cursor-pointer mb-0">
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(e) => setUnreadOnly(e.target.checked)}
          />
          Unread only
        </label>
      </div>

      {loading ? (
        <div className={styles.stack}>
          {[1, 2, 3].map((i) => (
            <div key={i} className={`${styles.skeletonBox} animate-pulse`} style={{ minHeight: 84 }} />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className={styles.emptyState}>
          <i className="fa-regular fa-bell text-2xl mb-2 d-block" aria-hidden="true" />
          <p className="mb-0">
            {unreadOnly ? "No unread notifications right now." : "You have no notifications yet."}
          </p>
        </div>
      ) : (
        <div className={styles.stack}>
          {rows.map((n) => {
            const replies = (n.data as { replies?: Reply[] } | undefined)?.replies ?? [];
            const isReplying = activeReplyId === n._id;
            return (
              <div
                key={n._id}
                className={`${styles.notifItem} ${!n.isRead ? styles.notifItemUnread : ""}`}
              >
                <div className="d-flex justify-content-between align-items-start flex-wrap gap-3">
                  <div>
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      {!n.isRead && (
                        <span className={`${styles.statusPill} ${styles.statusOrange}`}>New</span>
                      )}
                      <span className={`${styles.statusPill} ${styles.statusNeutral}`}>{n.type}</span>
                      <h5 className="mb-0 text-base fw-bold">{n.title}</h5>
                    </div>
                    <p className="mt-2 mb-1 text-sm">{n.message}</p>
                    <p className="text-xs text-muted mb-0">
                      {n.createdAt ? formatDate(n.createdAt) : ""}
                    </p>
                  </div>
                  <div className={styles.heroActions}>
                    <button
                      type="button"
                      className={styles.actionBtnGhost}
                      onClick={() => toggleRead(n._id, !n.isRead)}
                    >
                      {n.isRead ? "Mark unread" : "Mark read"}
                    </button>
                    <button
                      type="button"
                      className={styles.actionBtnOutline}
                      onClick={() => {
                        setActiveReplyId(isReplying ? null : n._id);
                        setReplyText("");
                      }}
                    >
                      {isReplying ? "Close" : "Reply"}
                    </button>
                  </div>
                </div>

                {replies.length > 0 && (
                  <div className="mt-3 pt-3 border-top space-y-2">
                    {replies.map((r, idx) => (
                      <div key={idx} className="text-sm">
                        <span className="fw-semibold">{r.userName || "Reply"}:</span>{" "}
                        <span>{r.message}</span>
                      </div>
                    ))}
                  </div>
                )}

                {isReplying && (
                  <div className="mt-3 pt-3 border-top d-flex gap-2 flex-wrap">
                    <input
                      type="text"
                      className="form-control form-control-sm flex-grow-1"
                      style={{ maxWidth: 420 }}
                      placeholder="Write a reply..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                    />
                    <button
                      type="button"
                      className={styles.actionBtnPrimary}
                      disabled={replying || !replyText.trim()}
                      onClick={() => sendReply(n._id)}
                    >
                      {replying ? "Sending…" : "Send Reply"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
