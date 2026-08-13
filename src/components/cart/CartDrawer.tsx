"use client";

import Link from "next/link";
import { useMounted } from "@/hooks/useMounted";
import { SafeImage } from "@/components/ui/SafeImage";
import { useCartStore } from "@/stores/cart-store";
import { formatPrice } from "@/lib/utils";

export function CartDrawer() {
  const mounted = useMounted();
  const {
    open,
    setOpen,
    items,
    updateQuantity,
    removeItem,
    subtotal,
    tax,
    deliveryFee,
    couponDiscount,
    total,
  } = useCartStore();

  if (!mounted || !open) return null;

  return (
    <>
      <button
        type="button"
        className="position-fixed top-0 start-0 w-100 h-100 border-0"
        style={{ background: "rgba(0,0,0,0.5)", zIndex: "var(--z-overlay-backdrop)" }}
        onClick={() => setOpen(false)}
        aria-label="Close cart overlay"
      />
      <aside
        className="cart-drawer position-fixed top-0 end-0 h-100 d-flex flex-column"
        style={{ width: "min(100%, 400px)", zIndex: "var(--z-overlay-panel)" }}
        role="dialog"
        aria-label="Shopping cart"
      >
        <div className="d-flex justify-content-between align-items-center p-3 border-bottom">
          <h5 className="mb-0">Your Cart</h5>
          <button type="button" className="btn-close" onClick={() => setOpen(false)} aria-label="Close" />
        </div>
        <div className="flex-grow-1 overflow-auto p-3">
          {items.length === 0 ? (
            <p className="text-center text-muted py-5">Cart is empty</p>
          ) : (
            items.map((item) => (
              <div key={item.productId} className="d-flex gap-3 mb-3 pb-3 border-bottom">
                {item.image && (
                  <SafeImage src={item.image} alt={item.name} width={72} height={72} />
                )}
                <div className="flex-grow-1">
                  <h6 className="mb-1">{item.name}</h6>
                  <p className="text-primary mb-2">{formatPrice(item.price)}</p>
                  <div className="d-flex align-items-center gap-2">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm p-1 py-0"
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                    >
                      −
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm p-1 py-0"
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                    >
                      +
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm text-danger ms-auto p-1 py-0"
                      onClick={() => removeItem(item.productId)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
        {items.length > 0 && (
          <div className="p-3 border-top">
            <div className="d-flex justify-content-between small mb-1">
              <span>Subtotal</span>
              <span>{formatPrice(subtotal())}</span>
            </div>
            <div className="d-flex justify-content-between small mb-1">
              {/* Each product carries its own rate (0/5/12/18/28), so naming one
                  here was wrong the moment a 12% item entered the cart. */}
              <span>GST</span>
              <span>{formatPrice(tax())}</span>
            </div>
            {deliveryFee > 0 && (
              <div className="d-flex justify-content-between small mb-1">
                <span>Delivery</span>
                <span>{formatPrice(deliveryFee)}</span>
              </div>
            )}
            {couponDiscount > 0 && (
              <div className="d-flex justify-content-between small mb-1 text-success">
                <span>Coupon</span>
                <span>-{formatPrice(couponDiscount)}</span>
              </div>
            )}
            <div className="d-flex justify-content-between fw-bold mb-3">
              <span>Total</span>
              <span className="text-primary">{formatPrice(total())}</span>
            </div>
            <Link href="/checkout" className="btn btn-primary w-100" onClick={() => setOpen(false)}>
              Checkout
            </Link>
          </div>
        )}
      </aside>
    </>
  );
}
