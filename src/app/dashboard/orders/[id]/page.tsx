"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { DeliveryOtpPanel } from "@/components/dashboard/DeliveryOtpPanel";
import { api, fetchApi, patchApi, postApi } from "@/lib/api";
import type { DashboardOrder } from "@/lib/dashboard/types";
import { formatDate, formatPrice, getApiErrorMessage } from "@/lib/utils";

const ORDER_STATUSES = ["Pending", "Confirmed", "Packed", "Delivered", "Cancelled"];
const PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded"];

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [order, setOrder] = useState<DashboardOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchApi<DashboardOrder>(`/orders/${id}`);
      setOrder(data);
      setStatus(data.status);
      setPaymentStatus(data.paymentStatus ?? "pending");
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function updateStatus(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      await patchApi(`/orders/${id}/status`, { status, note: note || undefined });
      setMessage("Status updated");
      load();
    } catch (err) {
      // The server explains *why* — most usefully "confirm with the customer's
      // OTP" — and swallowing that left the button looking simply broken.
      setMessage(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function updatePayment(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await patchApi(`/orders/${id}/payment-status`, {
        paymentStatus,
        note: note || undefined,
      });
      setMessage("Payment status updated");
      load();
    } catch {
      setMessage("Failed to update payment");
    } finally {
      setSaving(false);
    }
  }

  async function markDelivered() {
    try {
      await patchApi(`/orders/${id}/status`, { status: "Delivered", note: "Marked delivered" });
      setStatus("Delivered");
      load();
    } catch (err) {
      setMessage(getApiErrorMessage(err));
    }
  }

  async function downloadInvoice() {
    if (!order?.invoice) return;
    try {
      const { data } = await api.get(`/invoices/${order.invoice}/pdf`, { responseType: "blob" });
      const url = URL.createObjectURL(data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `invoice-${order.orderNumber}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setMessage("Could not download invoice");
    }
  }

  async function cancelOrder() {
    if (!confirm("Cancel this order?")) return;
    try {
      await postApi(`/orders/${id}/cancel`, { reason: "Cancelled by admin" });
      load();
    } catch {
      setMessage("Could not cancel order");
    }
  }

  if (loading) {
    return (
      <DashboardShell title="Order details">
        <div className="dash-skeleton h-64 rounded-lg" />
      </DashboardShell>
    );
  }

  if (!order) {
    return (
      <DashboardShell title="Order details">
        <p className="text-gray-400">Order not found.</p>
        <Link href="/dashboard/orders" className="dash-btn-ghost mt-4 inline-block">
          ← Back to orders
        </Link>
      </DashboardShell>
    );
  }

  const addr = order.deliveryAddress;

  return (
    <DashboardShell title={`Order ${order.orderNumber}`}>
      <div className="flex flex-wrap gap-3 mb-4 items-center justify-between">
        <Link href="/dashboard/orders" className="text-sm text-gray-400 hover:text-[#ff5917]">
          ← Back to orders
        </Link>
        <div className="flex gap-2">
          {order.invoice && (
            <button type="button" className="dash-btn-ghost text-sm" onClick={downloadInvoice}>
              Download invoice
            </button>
          )}
          {order.status !== "Delivered" && order.status !== "Cancelled" && (
            <button type="button" className="dash-btn-primary text-sm" onClick={markDelivered}>
              Mark delivered
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="dash-card">
          <h3 className="font-semibold mb-3">Summary</h3>
          <dl className="text-sm space-y-2 text-gray-300">
            <div className="flex justify-between">
              <dt>Status</dt>
              <dd>{order.status}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Payment</dt>
              <dd>
                {order.paymentStatus} · {order.paymentMethod}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd>{formatPrice(order.subtotal ?? 0)}</dd>
            </div>
            <div className="flex justify-between font-medium text-white">
              <dt>Total</dt>
              <dd>{formatPrice(order.total ?? 0)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Placed</dt>
              <dd>{formatDate(order.createdAt)}</dd>
            </div>
          </dl>
        </div>

        <div className="dash-card">
          <h3 className="font-semibold mb-3">Customer</h3>
          <p className="text-sm text-gray-300">
            {order.customer?.name ?? order.user?.name ?? "Guest"}
          </p>
          {order.customer?.phone && <p className="text-sm text-gray-400">{order.customer.phone}</p>}
          {order.customer?.email && <p className="text-sm text-gray-400">{order.customer.email}</p>}
        </div>

        <div className="dash-card lg:col-span-2">
          <h3 className="font-semibold mb-3">Items</h3>
          <div className="dash-table-wrap">
            <table className="dash-table text-sm">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>Rate</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {order.items?.map((item, i) => (
                  <tr key={i}>
                    <td>{item.name ?? item.product?.name ?? "—"}</td>
                    <td>{item.qty}</td>
                    <td>{formatPrice(item.rate ?? 0)}</td>
                    <td>{formatPrice(item.amount ?? 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {addr && (
          <div className="dash-card">
            <h3 className="font-semibold mb-3">Delivery address</h3>
            <p className="text-sm text-gray-300">
              {[addr.street, addr.city, addr.pincode].filter(Boolean).join(", ")}
            </p>
          </div>
        )}

        {order.trackingHistory && order.trackingHistory.length > 0 && (
          <div className="dash-card">
            <h3 className="font-semibold mb-3">Timeline</h3>
            <ul className="text-sm space-y-2 text-gray-300">
              {order.trackingHistory.map((t, i) => (
                <li key={i}>
                  <span className="text-[#ff5917]">{t.status}</span>
                  {t.note && ` — ${t.note}`}
                  <span className="text-gray-500 block text-xs">{formatDate(t.at)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <DeliveryOtpPanel
          orderId={order._id}
          orderStatus={order.status}
          channel={order.channel}
          onVerified={load}
        />

        <div className="dash-card lg:col-span-2">
          <h3 className="font-semibold mb-3">Payment status</h3>
          <form onSubmit={updatePayment} className="flex flex-col sm:flex-row gap-3 flex-wrap mb-6">
            <select
              className="dash-input w-auto min-w-[160px]"
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value)}
            >
              {PAYMENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <button type="submit" className="dash-btn-ghost" disabled={saving}>
              Update payment
            </button>
          </form>
          <h3 className="font-semibold mb-3">Update status</h3>
          {message && <p className="text-sm text-[#ff5917] mb-2">{message}</p>}
          <form onSubmit={updateStatus} className="flex flex-col sm:flex-row gap-3 flex-wrap">
            <select className="dash-input w-auto min-w-[160px]" value={status} onChange={(e) => setStatus(e.target.value)}>
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <input
              className="dash-input flex-1 min-w-[200px]"
              placeholder="Note (optional)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <button type="submit" className="dash-btn-primary" disabled={saving}>
              {saving ? "Updating…" : "Update status"}
            </button>
            {order.status !== "Cancelled" && (
              <button type="button" className="dash-btn-danger" onClick={cancelOrder}>
                Cancel order
              </button>
            )}
          </form>
        </div>
      </div>
    </DashboardShell>
  );
}
