"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { fetchApi, patchApi, postApi } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/utils";
import type { DashboardNotification } from "@/lib/dashboard/entities";

const emptyForm = {
  type: "system",
  title: "",
  message: "",
  priority: "medium",
  recipient: "",
};

type Reply = { message: string; userName?: string; createdAt?: string };

export default function NotificationsPage() {
  const [rows, setRows] = useState<DashboardNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [adminView, setAdminView] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<DashboardNotification | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (unreadOnly) params.unread = "true";
      if (adminView) params.all = "true";
      const data = await fetchApi<DashboardNotification[]>("/notifications", params);
      setRows(Array.isArray(data) ? data : []);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [unreadOnly, adminView]);

  useEffect(() => {
    load();
  }, [load]);

  async function createNotification(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await postApi("/notifications", {
        type: form.type,
        title: form.title,
        message: form.message,
        priority: form.priority,
        recipient: form.recipient || undefined,
      });
      setForm(emptyForm);
      toast.success("Notification sent");
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function toggleRead(id: string, read: boolean) {
    await patchApi(`/notifications/${id}/${read ? "read" : "unread"}`, {});
    load();
    if (selected?._id === id) {
      setSelected((s) => (s ? { ...s, isRead: read } : s));
    }
  }

  async function sendReply() {
    if (!selected || !replyText.trim()) return;
    setReplying(true);
    try {
      await postApi(`/notifications/${selected._id}/reply`, { message: replyText.trim() });
      toast.success("Reply sent");
      setReplyText("");
      load();
      setSelected(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setReplying(false);
    }
  }

  const replies = (selected?.data as { replies?: Reply[] } | undefined)?.replies ?? [];

  return (
    <DashboardShell title="Notifications">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="dash-card lg:col-span-1">
          <h3 className="font-semibold mb-3">Create notification</h3>
          <form onSubmit={createNotification} className="space-y-3">
            <div>
              <label className="dash-label">Type</label>
              <select className="dash-input" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
                <option value="system">System</option>
                <option value="new_order">Order</option>
                <option value="payment">Payment</option>
                <option value="low_stock">Low stock</option>
              </select>
            </div>
            <div>
              <label className="dash-label">Title *</label>
              <input className="dash-input" required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
            </div>
            <div>
              <label className="dash-label">Message</label>
              <textarea className="dash-input" rows={3} value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} />
            </div>
            <div>
              <label className="dash-label">Recipient user ID (blank = broadcast)</label>
              <input className="dash-input" value={form.recipient} onChange={(e) => setForm((f) => ({ ...f, recipient: e.target.value }))} />
            </div>
            <button type="submit" className="dash-btn-primary w-full" disabled={saving}>
              {saving ? "Sending…" : "Send notification"}
            </button>
          </form>
        </div>
        <div className="lg:col-span-2">
          <div className="flex flex-wrap gap-4 mb-4">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                className="dash-checkbox"
                checked={unreadOnly}
                onChange={(e) => setUnreadOnly(e.target.checked)}
              />
              Unread only
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                className="dash-checkbox"
                checked={adminView}
                onChange={(e) => setAdminView(e.target.checked)}
              />
              All notifications (admin)
            </label>
          </div>
          {loading ? (
            <div className="dash-skeleton h-48 rounded-lg" />
          ) : rows.length === 0 ? (
            <p className="text-gray-400 text-center py-10">No notifications.</p>
          ) : (
            <ul className="space-y-3">
              {rows.map((n) => (
                <li
                  key={n._id}
                  className={`dash-card cursor-pointer transition-colors ${!n.isRead ? "border-[#ff5917]/50 ring-1 ring-[#ff5917]/20" : ""} ${selected?._id === n._id ? "bg-white/5" : ""}`}
                  onClick={() => setSelected(n)}
                >
                  <div className="flex justify-between gap-3 items-start">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {!n.isRead && (
                          <span className="w-2 h-2 rounded-full bg-[#ff5917] shrink-0" aria-hidden />
                        )}
                        <p className="font-medium truncate">{n.title}</p>
                      </div>
                      {n.message && <p className="text-sm text-gray-400 mt-1 line-clamp-2">{n.message}</p>}
                      <p className="text-xs text-gray-500 mt-2">
                        {n.type} · {n.priority}
                        {n.createdAt && ` · ${new Date(n.createdAt).toLocaleString("en-IN")}`}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="dash-btn-ghost text-xs shrink-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleRead(n._id, !n.isRead);
                      }}
                    >
                      {n.isRead ? "Unread" : "Read"}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {selected && (
        <div className="dash-modal-overlay mt-6" onClick={() => setSelected(null)}>
          <div
            className="dash-modal max-w-lg w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold mb-2">{selected.title}</h3>
            {selected.message && <p className="text-gray-400 text-sm mb-4">{selected.message}</p>}
            {replies.length > 0 && (
              <div className="mb-4 space-y-2 max-h-40 overflow-y-auto">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Replies</p>
                {replies.map((r, i) => (
                  <div key={i} className="text-sm bg-white/5 rounded p-2">
                    <span className="text-[#ff5917] text-xs">{r.userName || "Admin"}</span>
                    <p>{r.message}</p>
                  </div>
                ))}
              </div>
            )}
            <textarea
              className="dash-input mb-3"
              rows={3}
              placeholder="Write a reply…"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
            />
            <div className="flex gap-2 justify-end">
              <button type="button" className="dash-btn-ghost" onClick={() => setSelected(null)}>
                Close
              </button>
              <button
                type="button"
                className="dash-btn-primary"
                disabled={replying || !replyText.trim()}
                onClick={sendReply}
              >
                {replying ? "Sending…" : "Send reply"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
