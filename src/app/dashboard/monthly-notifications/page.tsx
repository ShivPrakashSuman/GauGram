"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { fetchApi, postApi } from "@/lib/api";
import { formatDate, getApiErrorMessage } from "@/lib/utils";

interface NotificationLog {
  _id: string;
  recipientType: string;
  recipientName?: string;
  monthKey: string;
  channel: string;
  status: string;
  sentAt?: string;
  lastError?: string;
  createdAt?: string;
}

interface StatusBoard {
  monthKey: string;
  sent: number;
  failed: number;
  pending: number;
  totalLogs: number;
}

export default function MonthlyNotificationsPage() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [logs, setLogs] = useState<NotificationLog[]>([]);
  const [board, setBoard] = useState<StatusBoard | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [typeFilter, setTypeFilter] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { month };
      if (typeFilter) params.recipientType = typeFilter;
      const [logData, statusData] = await Promise.all([
        fetchApi<NotificationLog[]>("/monthly-notifications/logs", params),
        fetchApi<StatusBoard>("/monthly-notifications/status", { month }),
      ]);
      setLogs(Array.isArray(logData) ? logData : []);
      setBoard(statusData);
    } catch {
      setLogs([]);
      setBoard(null);
    } finally {
      setLoading(false);
    }
  }, [month, typeFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  async function sendAll() {
    setSending(true);
    try {
      await postApi("/monthly-notifications/send", {
        month,
        types: typeFilter ? [typeFilter] : ["farmer", "customer", "employee"],
      });
      toast.success("Monthly notifications queued");
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  async function resend(id: string) {
    try {
      await postApi(`/monthly-notifications/resend/${id}`, {});
      toast.success("Resent");
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  async function runScheduler() {
    try {
      const result = await postApi<{ ran?: boolean }>("/monthly-notifications/run-scheduler", {});
      toast.success(result?.ran ? "Scheduler executed" : "Scheduler not due today");
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  return (
    <DashboardShell title="Monthly Notifications">
      <div className="flex flex-wrap gap-3 mb-4 items-end">
        <div>
          <label className="dash-label">Month</label>
          <input
            type="month"
            className="dash-input"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </div>
        <div>
          <label className="dash-label">Recipient type</label>
          <select className="dash-input" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="">All</option>
            <option value="farmer">Farmers</option>
            <option value="customer">Customers</option>
            <option value="employee">Employees</option>
          </select>
        </div>
        <button type="button" className="dash-btn-primary" disabled={sending} onClick={sendAll}>
          {sending ? "Sending…" : "Send monthly batch"}
        </button>
        <button type="button" className="dash-btn-ghost" onClick={runScheduler}>
          Run scheduler
        </button>
        <Link href="/dashboard/settings" className="dash-btn-ghost inline-flex items-center text-sm no-underline">
          Scheduler settings →
        </Link>
      </div>

      {board && (
        <div className="grid gap-4 sm:grid-cols-4 mb-6">
          <div className="dash-card">
            <p className="text-xs text-gray-500">Sent</p>
            <p className="text-2xl font-semibold text-green-400">{board.sent}</p>
          </div>
          <div className="dash-card">
            <p className="text-xs text-gray-500">Failed</p>
            <p className="text-2xl font-semibold text-red-400">{board.failed}</p>
          </div>
          <div className="dash-card">
            <p className="text-xs text-gray-500">Pending</p>
            <p className="text-2xl font-semibold">{board.pending}</p>
          </div>
          <div className="dash-card">
            <p className="text-xs text-gray-500">Total logs</p>
            <p className="text-2xl font-semibold">{board.totalLogs}</p>
          </div>
        </div>
      )}

      <div className="dash-card overflow-x-auto">
        {loading ? (
          <div className="dash-skeleton h-32" />
        ) : (
          <table className="dash-table w-full text-sm">
            <thead>
              <tr>
                <th>Type</th>
                <th>Name</th>
                <th>Channel</th>
                <th>Status</th>
                <th>Sent</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-gray-500">
                    No notification logs for this month.
                  </td>
                </tr>
              ) : (
                logs.map((l) => (
                  <tr key={l._id}>
                    <td className="capitalize">{l.recipientType}</td>
                    <td>{l.recipientName || "—"}</td>
                    <td>{l.channel}</td>
                    <td>
                      <span
                        className={
                          l.status === "sent"
                            ? "text-green-400"
                            : l.status === "failed"
                              ? "text-red-400"
                              : "text-yellow-400"
                        }
                      >
                        {l.status}
                      </span>
                    </td>
                    <td>{l.sentAt ? formatDate(l.sentAt) : l.createdAt ? formatDate(l.createdAt) : "—"}</td>
                    <td>
                      {l.status === "failed" && (
                        <button type="button" className="dash-btn-ghost text-xs" onClick={() => resend(l._id)}>
                          Resend
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </DashboardShell>
  );
}
