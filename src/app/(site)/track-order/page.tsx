"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { fetchApi } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/utils";
import type { Order } from "@/types";

function TrackOrderForm() {
  const searchParams = useSearchParams();
  const initialId = searchParams.get("id") || "";
  const [orderId, setOrderId] = useState(initialId);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const track = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!orderId.trim()) return;
    setLoading(true);
    setError("");
    setOrder(null);
    try {
      const data = await fetchApi<Order & { trackingHistory?: { status: string; note?: string; at: string }[] }>(
        `/orders/${orderId.trim()}/tracking`
      );
      setOrder(data);
    } catch {
      try {
        const full = await fetchApi<Order>(`/orders/${orderId.trim()}`);
        setOrder(full);
      } catch {
        setError("Order not found. Please check your order ID.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bd-py-default">
      <div className="container max-w-lg">
        <form onSubmit={track} className="mb-4">
          <label className="form-label">Order ID</label>
          <div className="input-group">
            <input
              className="form-control"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="Enter order ID"
              required
            />
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "..." : "Track"}
            </button>
          </div>
        </form>
        {error && <p className="text-danger">{error}</p>}
        {order && (
          <div className="dash-card p-4" style={{ background: "#f4f1ea" }}>
            <h5>Order #{order.orderNumber || order._id}</h5>
            <p>
              <strong>Status:</strong> {order.status}
            </p>
            <p>
              <strong>Payment:</strong> {order.paymentStatus || "—"}
            </p>
            <p>
              <strong>Total:</strong> {formatPrice(order.total ?? order.totalAmount ?? 0)}
            </p>
            {order.createdAt && (
              <p>
                <strong>Placed:</strong> {formatDate(order.createdAt)}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export default function TrackOrderPage() {
  return (
    <>
      <Breadcrumb title="Track Order" />
      <Suspense fallback={<div className="container py-5 text-center">Loading...</div>}>
        <TrackOrderForm />
      </Suspense>
    </>
  );
}
