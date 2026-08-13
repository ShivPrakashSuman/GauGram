"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMounted } from "@/hooks/useMounted";
import { useCartStore } from "@/stores/cart-store";

const ITEMS = [
  { href: "/", label: "Home", icon: "fa-solid fa-home" },
  { href: "/shop", label: "Shop", icon: "fa-solid fa-store" },
  { href: "/cart", label: "Cart", icon: "fa-solid fa-cart-shopping", openCart: true },
  { href: "/account", label: "Account", icon: "fa-solid fa-user" },
  { label: "Menu", icon: "fa-solid fa-bars", openMenu: true },
];

interface MobileFooterProps {
  onMenuClick?: () => void;
}

export function MobileFooter({ onMenuClick }: MobileFooterProps) {
  const pathname = usePathname();
  const mounted = useMounted();
  const setOpen = useCartStore((s) => s.setOpen);

  return (
    <div className="mobile-footer line_animate d-lg-none fixed-bottom">
      <ul className="listWrap">
        {ITEMS.map((item, idx) => {
          const href = "href" in item ? item.href : undefined;
          const active =
            href && (href === "/" ? pathname === "/" : pathname.startsWith(href));

          if ("openCart" in item && item.openCart) {
            return (
              <li key="cart" className={`list ${active ? "active" : ""}`}>
                <button
                  type="button"
                  className="border-0 bg-transparent p-0 w-100"
                  onClick={() => setOpen(true)}
                  aria-label="Open cart"
                >
                  <i className={item.icon} />
                  <span className="text">{item.label}</span>
                </button>
              </li>
            );
          }

          if ("openMenu" in item && item.openMenu) {
            return (
              <li key="menu" className="list">
                <button
                  type="button"
                  className="border-0 bg-transparent p-0 w-100"
                  onClick={onMenuClick}
                  aria-label="Open menu"
                >
                  <i className={item.icon} />
                  <span className="text">{item.label}</span>
                </button>
              </li>
            );
          }

          if (!href) return null;

          return (
            <li key={href} className={`list ${active ? "active" : ""}`}>
              <Link href={href}>
                <i className={item.icon} />
                <span className="text">{item.label}</span>
              </Link>
            </li>
          );
        })}
        {mounted && (
          <li className="indicator">
            <div className="indicator-anim" />
          </li>
        )}
      </ul>
    </div>
  );
}
