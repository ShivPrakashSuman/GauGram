"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { useAuthStore } from "@/stores/auth-store";
import { fetchApi } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/utils";

interface OrderItem {
  name?: string;
  qty?: number;
  rate?: number;
  amount?: number;
}
interface OrderDetail {
  _id: string;
  orderNumber: string;
  status: string;
  paymentStatus?: string;
  paymentMethod?: string;
  subtotal?: number;
  gstAmount?: number;
  deliveryCharge?: number;
  discount?: number;
  total?: number;
  createdAt: string;
  items?: OrderItem[];
  deliveryAddress?: { street?: string; city?: string; pincode?: string };
  trackingHistory?: Array<{ status: string; note?: string; at: string }>;
}

export default function MyOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const router = useRouter();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push(`/login?redirect=/account/orders/${id}`);
      return;
    }
    (async () => {
      try {
        setOrder(await fetchApi<OrderDetail>(`/orders/${id}`));
      } catch {
        setOrder(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isAuthenticated, router]);

  return (
    <>
      <Breadcrumb title="Order Details" />
      <section className="bd-py-default">
        <div className="container">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <Link href="/account/orders" className="btn btn-outline-secondary btn-sm">
              ← My Orders
            </Link>
            <Link href={`/track-order?id=${id}`} className="btn btn-primary btn-sm">
              Track this order
            </Link>
          </div>

          {loading ? (
            <p className="text-muted">Loading…</p>
          ) : !order ? (
            <p className="text-muted">Order not found.</p>
          ) : (
            <div className="row gy-4">
              <div className="col-lg-7">
                <h5>Order {order.orderNumber}</h5>
                <p className="text-muted small mb-3">
                  Placed on {formatDate(order.createdAt)} · Status: <strong>{order.status}</strong> ·
                  Payment: <span className="text-capitalize">{order.paymentStatus}</span>
                  {order.paymentMethod ? ` (${order.paymentMethod})` : ""}
                </p>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th className="text-center">Qty</th>
                      <th className="text-end">Rate</th>
                      <th className="text-end">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(order.items ?? []).map((it, i) => (
                      <tr key={i}>
                        <td>{it.name}</td>
                        <td className="text-center">{it.qty}</td>
                        <td className="text-end">{formatPrice(it.rate ?? 0)}</td>
                        <td className="text-end">{formatPrice(it.amount ?? 0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {order.deliveryAddress?.street && (
                  <p className="small text-muted">
                    <strong>Delivery to:</strong> {order.deliveryAddress.street}
                    {order.deliveryAddress.city ? `, ${order.deliveryAddress.city}` : ""}
                    {order.deliveryAddress.pincode ? ` - ${order.deliveryAddress.pincode}` : ""}
                  </p>
                )}
              </div>
              <div className="col-lg-5">
                <div className="p-4 rounded" style={{ background: "#f4f1ea" }}>
                  <h6 className="mb-3">Summary</h6>
                  <div className="d-flex justify-content-between mb-2">
                    <span>Subtotal</span>
                    <span>{formatPrice(order.subtotal ?? 0)}</span>
                  </div>
                  <div className="d-flex justify-content-between mb-2">
                    <span>GST</span>
                    <span>{formatPrice(order.gstAmount ?? 0)}</span>
                  </div>
                  <div className="d-flex justify-content-between mb-2">
                    <span>Delivery</span>
                    <span>{formatPrice(order.deliveryCharge ?? 0)}</span>
                  </div>
                  {(order.discount ?? 0) > 0 && (
                    <div className="d-flex justify-content-between mb-2 text-success">
                      <span>Discount</span>
                      <span>-{formatPrice(order.discount ?? 0)}</span>
                    </div>
                  )}
                  <hr />
                  <div className="d-flex justify-content-between fw-bold fs-5">
                    <span>Total</span>
                    <span>{formatPrice(order.total ?? 0)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
