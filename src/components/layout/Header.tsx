"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMounted } from "@/hooks/useMounted";
import { SafeImage } from "@/components/ui/SafeImage";
import { useCartStore } from "@/stores/cart-store";
import {
  settingBool,
  settingStr,
  socialLinksFromSettings,
  usePublicSettings,
} from "@/contexts/public-settings-context";
import { SearchModal } from "./SearchModal";
import { AccountButton } from "./AccountButton";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/shop", label: "Shop" },
  { href: "/store-locator", label: "Store Locator" },
  { href: "/blog", label: "Blog" },
  {
    label: "Pages",
    children: [
      { href: "/faq", label: "FAQ" },
      { href: "/careers", label: "Careers" },
      { href: "/press", label: "Press" },
    ],
  },
  { href: "/contact", label: "Contact" },
];

export function Header() {
  const mounted = useMounted();
  const { settings } = usePublicSettings();
  const [darkMode, setDarkMode] = useState(false);
  const [sticky, setSticky] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const cartCount = useCartStore((s) => s.count());
  const location =
    settingStr(settings, "store_location") ||
    settingStr(settings, "company_address", "Kaithoon, Kota - Rajasthan");
  const hours = settingStr(settings, "business_hours", "9:00 am - 5:00 pm");
  const announcement = settingStr(settings, "announcement_text");
  const phone = settingStr(settings, "support_phone", "9057760469");
  // Settings → Company Info. Defaults to on so the box keeps showing on any
  // install that has never touched the toggle.
  const showCallBox = settingBool(settings, "header_call_box_enabled", true);
  const socials = socialLinksFromSettings(settings);

  useEffect(() => {
    const saved = localStorage.getItem("theme-mode");
    const isDark = saved === "dark-mode";
    setDarkMode(isDark);
    document.body.classList.toggle("dark-mode", isDark);
    document.body.classList.toggle("light-mode", !isDark);
  }, []);

  useEffect(() => {
    const onScroll = () => setSticky(window.scrollY > 80);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.body.classList.toggle("dark-mode", next);
    document.body.classList.toggle("light-mode", !next);
    localStorage.setItem("theme-mode", next ? "dark-mode" : "light-mode");
  };

  return (
    <header id="header" className="header">
      <div className="top-header">
        <div className="container">
          <div className="d-flex align-items-center justify-content-between">
            <div className="top-header-left">
              <ul className="d-flex">
                <li>
                  <span className="location-container" tabIndex={0}>
                    <i className="fa-solid fa-location-dot" />
                    <div className="tooltip-text">{location}</div>
                  </span>
                </li>
                <li>
                  <i className="fa-solid fa-stopwatch" /> {hours}
                </li>
                {announcement && (
                  <li className="d-none d-lg-inline">
                    <i className="fa-solid fa-bullhorn" /> {announcement}
                  </li>
                )}
              </ul>
            </div>
            <div className="top-header-right">
              <div className="header_social_links">
                Follow Us :
                <ul className="d-flex">
                  {socials.map((s) => (
                    <li key={s.key}>
                      <a href={s.url} target="_blank" rel="noreferrer">
                        <i className={s.icon} />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="navigator-wrapper">
        <div className={`navbar-area sticky-nav ${sticky ? "sticky-menu" : ""}`}>
          <div className="container">
            <div className="main-header">
              <div className="main_header_left">
                <Link href="/" className="logo">
                  <img src="/assets/images/logo-sm.webp" className="dark-logo" alt="GauGram" width={190} />
                  <img src="/assets/images/white-logo-sm.webp" className="white-logo" alt="GauGram" width={190} />
                </Link>
              </div>
              <div className="main_header_center">
                <nav className="main-navigation">
                  <div className="logo p-3 d-lg-none">
                    <Link href="/" className="logo">
                      <img src="/assets/images/logo-sm.webp" className="dark-logo" alt="GauGram" width={190}/>
                      <img src="/assets/images/white-logo-sm.webp" className="white-logo" alt="GauGram" width={190}/>
                    </Link>
                  </div>
                  <ul className="nav navbar-nav">
                    {NAV_LINKS.map((item) =>
                      item.children ? (
                        <li key={item.label} className="sub-menu-down">
                          <a href="#">
                            <span>{item.label}</span> <i className="fa-solid fa-chevron-down" />
                          </a>
                          <ul className="sub-menu">
                            {item.children.map((child) => (
                              <li key={child.href + child.label}>
                                <Link href={child.href}>{child.label}</Link>
                              </li>
                            ))}
                          </ul>
                        </li>
                      ) : (
                        <li key={item.href}>
                          <Link href={item.href!}>{item.label}</Link>
                        </li>
                      )
                    )}
                  </ul>
                </nav>
              </div>
              <div className="main_header_right d-flex align-items-center">
                <button
                  id="toggleBtn"
                  type="button"
                  className="theme-mode"
                  onClick={toggleTheme}
                  aria-label="Toggle theme"
                >
                  <i className={`fa-solid ${mounted && darkMode ? "fa-moon" : "fa-sun"}`} />
                </button>
                <button
                  type="button"
                  className="header-icon-btn mx-1 border-0 bg-transparent"
                  aria-label="Search"
                  onClick={() => setSearchOpen(true)}
                >
                  <i className="fa-solid fa-magnifying-glass" />
                </button>
                <Link href="/wishlist" className="header-icon-btn mx-1" aria-label="Wishlist">
                  <i className="fa-regular fa-heart" />
                </Link>
                <button
                  type="button"
                  className="header-icon-btn position-relative border-0 bg-transparent"
                  aria-label="Cart"
                  onClick={() => useCartStore.getState().setOpen(true)}
                >
                  <i className="fa-solid fa-cart-shopping" />
                  {mounted && cartCount > 0 && (
                    /* `top-0 start-100 translate-middle` centred the badge on the
                       button's corner, so half of it hung outside the header.
                       This keeps it tucked inside the button. */
                    <span className="cart-count-badge badge" suppressHydrationWarning>
                      {cartCount > 99 ? "99+" : cartCount}
                    </span>
                  )}
                </button>
                {/* Login/account sits immediately left of the call box, so the
                    phone number stays the last thing on the row. */}
                <AccountButton />
                {/* Only on very wide screens: keeping this at xl squeezed the nav
                    onto two lines. The number is still in the footer and on the
                    contact page. Hidden entirely when the shop turns it off in
                    Settings → Company Info. */}
                {showCallBox && (
                  <div className="header-phone-numbers d-none d-xxl-inline-grid">
                    <span className="intro-text">Call and Order in</span>
                    <a href={`tel:${phone.replace(/\s/g, "")}`} className="phone-number fw-bold">
                      <i className="fa fa-phone me-1" /> {phone}
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}
