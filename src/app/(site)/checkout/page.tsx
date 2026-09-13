"use client";

import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { useCartStore } from "@/stores/cart-store";
import { useAuthStore } from "@/stores/auth-store";
import { useMounted } from "@/hooks/useMounted";
import { formatPrice } from "@/lib/utils";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { postApi } from "@/lib/api";
import { checkDelivery, getPublicSettings } from "@/lib/services/public-settings";
import { toast } from "sonner";


// Reads live CMS/catalogue data from the API at request time, so it must not be prerendered at build.
export const dynamic = "force-dynamic";

interface RazorpayInfo {
  key?: string;
  orderId: string;
  amount: number;
  currency: string;
}

export default function CheckoutPage() {
  const { items, subtotal, tax, deliveryFee, couponDiscount, total, clearCart, setDeliveryFee } =
    useCartStore();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const mounted = useMounted();
  const router = useRouter();
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "Razorpay">("COD");
  const [onlinePayEnabled, setOnlinePayEnabled] = useState(false);
  const [deliveryOk, setDeliveryOk] = useState<boolean | null>(null);
  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  // Only offer online payment when the backend actually has Razorpay configured;
  // otherwise the option is disabled so orders don't fail on submit.
  useEffect(() => {
    getPublicSettings()
      .then((s) => setOnlinePayEnabled(Boolean((s as { onlinePaymentEnabled?: boolean }).onlinePaymentEnabled)))
      .catch(() => setOnlinePayEnabled(false));
  }, []);

  const detectLocation = () => {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setLat(latitude);
        setLng(longitude);
        try {
          const result = await checkDelivery(latitude, longitude);
          setDeliveryOk(result.eligible ?? result.allowed);
          setDistanceKm(result.distanceKm ?? null);
          const fee = result.deliveryChargeEnabled ? (result.deliveryFee ?? 0) : 0;
          setDeliveryFee(fee);
          if (!result.eligible && !result.allowed) {
            toast.error(
              result.message || `Outside delivery zone (${result.distanceKm?.toFixed(1)} km)`
            );
          } else if (fee > 0) {
            toast.success(`Delivery charge: ${formatPrice(fee)}`);
          }
        } catch {
          setDeliveryOk(null);
          toast.error("Could not verify delivery");
        }
      },
      () => toast.error("Could not detect location — allow GPS access")
    );
  };

  useEffect(() => {
    if (!items.length) return;
    if (lat != null && lng != null) return;
    detectLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  const placeOrder = async () => {
    if (!items.length) return toast.error("Cart is empty");
    if (!isAuthenticated) {
      router.push("/login?redirect=/checkout");
      return;
    }
    if (!address.trim()) return toast.error("Enter delivery address");
    if (lat == null || lng == null) return toast.error("Detect your location first");
    if (deliveryOk === false) return toast.error("Delivery not available at your location");
    setLoading(true);
    let awaitingRazorpay = false;
    try {
      const order = await postApi<{ _id: string; razorpay?: RazorpayInfo }>("/orders", {
        items: items.map((i) => ({ productId: i.productId, qty: i.quantity })),
        deliveryAddress: {
          street: address,
          city,
          pincode,
          lat,
          lng,
        },
        paymentMethod,
      });

      if (paymentMethod === "Razorpay") {
        if (!order.razorpay?.key || !order.razorpay.orderId) {
          toast.error("Online payment is not configured. Please use Cash on Delivery.");
          setLoading(false);
          return;
        }
        if (!window.Razorpay) {
          toast.error("Payment library not loaded. Please retry.");
          setLoading(false);
          return;
        }
        const rzp = new window.Razorpay({
          key: order.razorpay.key,
          order_id: order.razorpay.orderId,
          amount: order.razorpay.amount,
          currency: order.razorpay.currency,
          name: "GauGram",
          description: "Order payment",
          theme: { color: "#ff5917" },
          handler: async (resp?: unknown) => {
            const r = resp as RazorpayHandlerResponse;
            try {
              await postApi("/orders/verify-payment", {
                razorpay_order_id: r.razorpay_order_id,
                razorpay_payment_id: r.razorpay_payment_id,
                razorpay_signature: r.razorpay_signature,
              });
              clearCart();
              toast.success("Payment successful!");
              router.push(`/track-order?id=${order._id}`);
            } catch {
              toast.error("Payment received but verification failed. Contact support.");
              setLoading(false);
            }
          },
          modal: {
            ondismiss: () => {
              setLoading(false);
              toast("Payment cancelled — your order is saved as unpaid.");
            },
          },
        });
        rzp.on("payment.failed", () => {
          toast.error("Payment failed. Please try again.");
          setLoading(false);
        });
        awaitingRazorpay = true;
        rzp.open();
        return; // loading stays true until handler / dismiss
      }

      // COD
      clearCart();
      toast.success("Order placed successfully!");
      router.push(`/track-order?id=${order._id}`);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || "Order failed");
    } finally {
      if (!awaitingRazorpay) setLoading(false);
    }
  };

  // Until the cart has rehydrated from localStorage it is empty on both sides,
  // and announcing "your cart is empty" against the server's HTML is what
  // triggers a hydration mismatch — and would flash the wrong message at
  // someone who does have items.
  if (!mounted) {
    return (
      <>
        <Breadcrumb title="Checkout" />
        <section className="bd-py-default">
          <div className="container text-center">
            <p>Loading your cart…</p>
          </div>
        </section>
      </>
    );
  }

  if (!items.length) {
    return (
      <>
        <Breadcrumb title="Checkout" />
        <section className="bd-py-default">
          <div className="container text-center">
            <p>Your cart is empty.</p>
            <a href="/shop" className="btn btn-primary mt-3">
              Continue shopping
            </a>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      <Breadcrumb title="Checkout" />
      <section className="bd-py-default">
        <div className="container">
          <div className="row gy-4">
            <div className="col-lg-7">
              <h4 className="mb-3">Delivery Details</h4>
              <button type="button" className="btn btn-primary btn-sm mb-3" onClick={detectLocation}>
                Detect location &amp; calculate delivery
              </button>
              {deliveryOk !== null && (
                <div
                  className={`alert ${deliveryOk ? "alert-success" : "alert-danger"} py-2 mb-3`}
                  role="status"
                >
                  {deliveryOk ? (
                    <>
                      Delivery available
                      {distanceKm != null && ` (${distanceKm.toFixed(1)} km)`}
                      {deliveryFee > 0 && ` · Charge: ${formatPrice(deliveryFee)}`}
                    </>
                  ) : (
                    <>Outside delivery zone{distanceKm != null && ` (${distanceKm.toFixed(1)} km)`}</>
                  )}
                </div>
              )}
              <textarea
                className="form-control mb-3"
                rows={3}
                placeholder="Street address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
              <div className="row g-2 mb-3">
                <div className="col-md-6">
                  <input
                    className="form-control"
                    placeholder="City"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
                <div className="col-md-6">
                  <input
                    className="form-control"
                    placeholder="Pincode"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                  />
                </div>
              </div>
              <div className="mb-3">
                <label className="me-3">
                  <input
                    type="radio"
                    checked={paymentMethod === "COD"}
                    onChange={() => setPaymentMethod("COD")}
                  />{" "}
                  Cash on Delivery
                </label>
                <label className={onlinePayEnabled ? "" : "text-muted"}>
                  <input
                    type="radio"
                    checked={paymentMethod === "Razorpay"}
                    disabled={!onlinePayEnabled}
                    onChange={() => setPaymentMethod("Razorpay")}
                  />{" "}
                  Online (Razorpay)
                  {!onlinePayEnabled && " — currently unavailable"}
                </label>
              </div>
              <ul className="list-unstyled small text-muted mb-0">
                {items.map((i) => (
                  <li key={i.productId} className="d-flex justify-content-between py-1">
                    <span>
                      {i.name} × {i.quantity}
                    </span>
                    <span>{formatPrice(i.price * i.quantity)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="col-lg-5">
              <div className="p-4 rounded sticky-top" style={{ background: "#f4f1ea", top: 100 }}>
                <h4 className="mb-3">Order summary</h4>
                <div className="d-flex justify-content-between mb-2">
                  <span>Subtotal</span>
                  <span>{formatPrice(subtotal())}</span>
                </div>
                <div className="d-flex justify-content-between mb-2">
                  <span>GST</span>
                  <span>{formatPrice(tax())}</span>
                </div>
                <div className="d-flex justify-content-between mb-2">
                  <span>Delivery</span>
                  <span>{deliveryFee > 0 ? formatPrice(deliveryFee) : "Free"}</span>
                </div>
                {couponDiscount > 0 && (
                  <div className="d-flex justify-content-between mb-2 text-success">
                    <span>Discount</span>
                    <span>-{formatPrice(couponDiscount)}</span>
                  </div>
                )}
                <hr />
                <div className="d-flex justify-content-between fw-bold fs-5">
                  <span>Total</span>
                  <span>{formatPrice(total())}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-primary w-100 mt-4"
                  onClick={placeOrder}
                  disabled={loading || deliveryOk === false}
                >
                  {loading ? "Placing order…" : "Place order"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
