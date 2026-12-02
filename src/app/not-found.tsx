import Link from "next/link";
import type { Metadata } from "next";
import { TemplateStyles } from "@/components/layout/TemplateStyles";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

/**
 * There was no 404 page at all, so a mistyped URL fell through to Next's bare
 * default — no branding, no way back into the shop. This one keeps the visitor
 * moving: the three links below cover almost every reason someone lands here.
 */
export default function NotFound() {
  return (
    <>
      <TemplateStyles />
      <div className="nf-shell">
      <div className="nf-card">
        {/* Same two-image logo as the header — styles.css swaps them by theme. */}
        <Link href="/" className="logo nf-logo">
          <img src="/assets/images/logo-sm.webp" className="dark-logo" alt="GauGram" width={200} />
          <img src="/assets/images/white-logo-sm.webp" className="white-logo" alt="GauGram" width={200} />
        </Link>

        <p className="nf-code" aria-hidden="true">
          404
        </p>
        <h1 className="nf-title">This page has gone to pasture</h1>
        <p className="nf-text">
          The page you were looking for isn&apos;t here — it may have been moved, or the
          link might have a typo. Everything else is still fresh.
        </p>

        <div className="nf-actions">
          <Link href="/" className="nf-btn nf-btn--primary">
            <i className="fa-solid fa-house" aria-hidden="true" /> Back to home
          </Link>
          <Link href="/shop" className="nf-btn nf-btn--ghost">
            <i className="fa-solid fa-basket-shopping" aria-hidden="true" /> Browse the shop
          </Link>
        </div>

        <div className="nf-links">
          <Link href="/track-order">Track an order</Link>
          <span aria-hidden="true">·</span>
          <Link href="/store-locator">Find our store</Link>
          <span aria-hidden="true">·</span>
          <Link href="/contact">Contact us</Link>
        </div>
      </div>
    </div>
    </>
  );
}
