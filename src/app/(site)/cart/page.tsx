"use client";

import { SafeImage } from "@/components/ui/SafeImage";
import Link from "next/link";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { useCartStore } from "@/stores/cart-store";
import { useMounted } from "@/hooks/useMounted";
import { formatPrice } from "@/lib/utils";

export default function CartPage() {
  const { items, updateQuantity, removeItem, total } = useCartStore();
  // The cart is `persist` with `skipHydration`, so the server always renders it
  // empty and `providers.tsx` fills it in from localStorage after mount. Reading
  // `items` straight into markup makes the first client render disagree with the
  // server's HTML — the same hydration mismatch the wishlist page guards against.
  const mounted = useMounted();

  return (
    <>
      <Breadcrumb title="Cart" />
      <section className="bd-py-default">
        <div className="container">
          {!mounted ? (
            <div className="text-center py-5">
              <p>Loading your cart…</p>
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-5">
              <p>Your cart is empty.</p>
              <Link href="/shop" className="btn btn-primary mt-3">Shop Now</Link>
            </div>
          ) : (
            <div className="row">
              <div className="col-lg-8">
                {items.map((item) => (
                  <div key={item.productId} className="d-flex gap-3 mb-4 align-items-center border-bottom pb-3">
                    {item.image && (
                      <SafeImage src={item.image} alt={item.name} width={80} height={80} />
                    )}
                    <div className="flex-grow-1">
                      <h5>{item.name}</h5>
                      <p>{formatPrice(item.price)}</p>
                      <input
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={(e) => updateQuantity(item.productId, Number(e.target.value))}
                        className="form-control w-auto"
                        style={{ width: 80 }}
                      />
                    </div>
                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeItem(item.productId)}>
                      Remove
                    </button>
                  </div>
                ))}
              </div>
              <div className="col-lg-4">
                <div className="dash-card p-4" style={{ background: "#f4f1ea" }}>
                  <h4>Order Summary</h4>
                  <p className="fs-4 fw-bold text-primary">{formatPrice(total())}</p>
                  <Link href="/checkout" className="btn btn-primary w-100">Proceed to Checkout</Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
