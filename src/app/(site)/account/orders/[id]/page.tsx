"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { OrderReviewPanel } from "@/components/reviews/OrderReviewPanel";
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
  deliveryOtp?: {
    /** Only ever present on the customer's own order, and only while unused. */
    code?: string;
    applicable?: boolean;
    verified?: boolean;
    expired?: boolean;
    expiresAt?: string;
  };
}

export default function MyOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const { isAuthenticated, isInitialized } = useAuthStore();
  const router = useRouter();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // The session resolves asynchronously, so `isAuthenticated` is false for the
    // first render of *every* visit. Redirecting on that alone bounced signed-in
    // customers straight back to the login page whenever they opened an order
    // link directly — waiting for `isInitialized` is what the account page
    // already does.
    if (!isInitialized) return;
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
  }, [id, isAuthenticated, isInitialized, router]);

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

                {order.status === "Delivered" && <OrderReviewPanel orderId={order._id} />}
              </div>
              <div className="col-lg-5">
                {/* The code is the customer's proof the box reached them, so it
                    sits above the money — it is the thing they need at the door. */}
                {order.deliveryOtp?.code && (
                  <div className="otp-card mb-4">
                    <h6 className="otp-card__title">Your delivery code</h6>
                    <p className="otp-card__code">{order.deliveryOtp.code}</p>
                    <p className="otp-card__hint">
                      Read this out to the delivery person <strong>only after</strong> you have
                      received your order. They enter it to complete the delivery.
                    </p>
                    {order.deliveryOtp.expiresAt && (
                      <p className="otp-card__meta">
                        Valid until {formatDate(order.deliveryOtp.expiresAt)},{" "}
                        {new Date(order.deliveryOtp.expiresAt).toLocaleTimeString()}
                      </p>
                    )}
                  </div>
                )}

                {order.deliveryOtp?.verified && (
                  <p className="otp-confirmed mb-4">
                    <i className="fa-solid fa-circle-check" aria-hidden="true" /> Delivery confirmed
                    with your code.
                  </p>
                )}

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
