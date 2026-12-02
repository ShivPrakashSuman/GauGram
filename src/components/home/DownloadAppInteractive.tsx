"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { BrandMark } from "@/components/ui/BrandMark";
import { SafeImage } from "@/components/ui/SafeImage";
import { formatPrice } from "@/lib/utils";
import type { Product } from "@/types";

interface DownloadStoreButtonsProps {
  playStoreUrl?: string;
  appStoreUrl?: string;
}

function GooglePlayIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M3.61 1.814L13.793 12 3.61 22.186a1.75 1.75 0 0 1-.61-1.335V3.149c0-.517.224-.998.61-1.335z" />
      <path fill="#34A853" d="M17.207 8.586L13.793 12l-10.183-10.186c.387-.256.885-.29 1.338-.037l12.259 6.809z" />
      <path fill="#FBBC05" d="M20.692 10.522c1.077.598 1.077 2.358 0 2.956l-3.485 1.936L13.793 12l3.414-3.414 3.485 1.936z" />
      <path fill="#EA4335" d="M17.207 15.414L4.948 22.223c-.453.253-.951.219-1.338-.037L13.793 12l3.414 3.414z" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg width="22" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
    </svg>
  );
}

export function DownloadStoreButtons({
  playStoreUrl,
  appStoreUrl,
}: DownloadStoreButtonsProps) {
  const showPlay = Boolean(playStoreUrl) || !appStoreUrl;
  const showApple = Boolean(appStoreUrl) || !playStoreUrl;

  const notifyComingSoon = (storeName: string) => {
    toast.info(`GauGram ${storeName} app is launching soon! Order fresh products online anytime.`);
  };

  return (
    <div className="gg-app-stores">
      {showPlay &&
        (playStoreUrl ? (
          <a
            href={playStoreUrl}
            className="gg-store-btn"
            target="_blank"
            rel="noreferrer"
          >
            <span className="gg-store-btn__icon">
              <GooglePlayIcon />
            </span>
            <span className="gg-store-btn__text">
              <span className="gg-store-btn__small">GET IT ON</span>
              <span className="gg-store-btn__big">Google Play</span>
            </span>
          </a>
        ) : (
          <button
            type="button"
            className="gg-store-btn"
            onClick={() => notifyComingSoon("Android")}
          >
            <span className="gg-store-btn__icon">
              <GooglePlayIcon />
            </span>
            <span className="gg-store-btn__text">
              <span className="gg-store-btn__small">COMING SOON ON</span>
              <span className="gg-store-btn__big">Google Play</span>
            </span>
          </button>
        ))}

      {showApple &&
        (appStoreUrl ? (
          <a
            href={appStoreUrl}
            className="gg-store-btn gg-store-btn--outline"
            target="_blank"
            rel="noreferrer"
          >
            <span className="gg-store-btn__icon">
              <AppleIcon />
            </span>
            <span className="gg-store-btn__text">
              <span className="gg-store-btn__small">Download on the</span>
              <span className="gg-store-btn__big">App Store</span>
            </span>
          </a>
        ) : (
          <button
            type="button"
            className="gg-store-btn gg-store-btn--outline"
            onClick={() => notifyComingSoon("iOS")}
          >
            <span className="gg-store-btn__icon">
              <AppleIcon />
            </span>
            <span className="gg-store-btn__text">
              <span className="gg-store-btn__small">Coming soon on</span>
              <span className="gg-store-btn__big">App Store</span>
            </span>
          </button>
        ))}
    </div>
  );
}

interface MockupProduct {
  id: string;
  name: string;
  price: number;
  unitLabel: string;
  image: string;
  tab: "dairy" | "bakery" | "sweets";
}

const FALLBACK_APP_PRODUCTS: MockupProduct[] = [
  {
    id: "m1",
    name: "A2 Cow Milk",
    price: 60,
    unitLabel: "Ltr",
    image: "/assets/images/gallery/img1.png",
    tab: "dairy",
  },
  {
    id: "m2",
    name: "Fresh Paneer",
    price: 260,
    unitLabel: "kg",
    image: "/assets/images/gallery/img2.png",
    tab: "dairy",
  },
  {
    id: "m3",
    name: "Desi Cow Ghee",
    price: 850,
    unitLabel: "kg",
    image: "/assets/images/gallery/img3.png",
    tab: "dairy",
  },
  {
    id: "m4",
    name: "Artisan Milk Bread",
    price: 55,
    unitLabel: "pack",
    image: "/assets/images/gallery/img4.png",
    tab: "bakery",
  },
  {
    id: "m5",
    name: "Butter Rusk Toast",
    price: 90,
    unitLabel: "pack",
    image: "/assets/images/gallery/img5.png",
    tab: "bakery",
  },
  {
    id: "m6",
    name: "Atta Cookies",
    price: 140,
    unitLabel: "box",
    image: "/assets/images/gallery/img6.png",
    tab: "bakery",
  },
  {
    id: "m7",
    name: "Malai Peda",
    price: 380,
    unitLabel: "kg",
    image: "/assets/images/gallery/img2.png",
    tab: "sweets",
  },
  {
    id: "m8",
    name: "Desi Ghee Besan Laddu",
    price: 420,
    unitLabel: "kg",
    image: "/assets/images/gallery/img3.png",
    tab: "sweets",
  },
  {
    id: "m9",
    name: "Fresh Kalakand",
    price: 440,
    unitLabel: "kg",
    image: "/assets/images/gallery/img1.png",
    tab: "sweets",
  },
];

function classifyTab(p: Product): "dairy" | "bakery" | "sweets" {
  const catName =
    typeof p.category === "object" && p.category?.name
      ? p.category.name.toLowerCase()
      : "";
  const type = (p.productType || "").toLowerCase();
  const title = (p.name || "").toLowerCase();
  if (catName.includes("sweet") || title.includes("peda") || title.includes("laddu") || title.includes("barfi") || title.includes("kalakand")) {
    return "sweets";
  }
  if (type === "bakery" || catName.includes("bakery") || title.includes("bread") || title.includes("cake") || title.includes("rusk") || title.includes("cookie")) {
    return "bakery";
  }
  return "dairy";
}

export function AppPhoneMockups({ products = [] }: { products?: Product[] }) {
  const [activeTab, setActiveTab] = useState<"dairy" | "bakery" | "sweets">("dairy");
  const [cartBadge, setCartBadge] = useState(2);

  const itemsByTab = useMemo(() => {
    const live: MockupProduct[] = products
      .filter((p) => p && p.name)
      .map((p) => ({
        id: p._id,
        name: p.name,
        price: p.salePrice ?? p.price ?? 0,
        unitLabel: (p as Product & { unit?: string }).unit?.toLowerCase() || "pack",
        image: p.images?.[0] || "/assets/images/gallery/img1.png",
        tab: classifyTab(p),
      }));

    const pick = (tab: "dairy" | "bakery" | "sweets") => {
      const matched = live.filter((x) => x.tab === tab);
      if (matched.length >= 3) return matched.slice(0, 3);
      const fallback = FALLBACK_APP_PRODUCTS.filter((x) => x.tab === tab);
      return [...matched, ...fallback].slice(0, 3);
    };

    return {
      dairy: pick("dairy"),
      bakery: pick("bakery"),
      sweets: pick("sweets"),
    };
  }, [products]);

  const visibleItems = itemsByTab[activeTab];
  const topTwo = visibleItems.slice(0, 2);
  const featured = visibleItems[2] ?? visibleItems[0];

  return (
    <div className="gg-mockups" aria-label="GauGram mobile app preview">
      <div className="gg-mockups__tag">
        <span className="gg-mockups__tag-dot" />
        Farm fresh &bull; Delivered locally
      </div>

      {/* Back Phone: Live Order Tracking Screen */}
      <div className="gg-phone gg-phone--back" aria-hidden="true">
        <div className="gg-phone__notch" />
        <div className="gg-phone__status">
          <span>9:41</span>
          <span className="gg-phone__status-icons">
            <i className="fa-solid fa-signal" />
            <i className="fa-solid fa-wifi" />
            <i className="fa-solid fa-battery-full" />
          </span>
        </div>

        <div className="gg-track-screen">
          <div className="gg-track-head">
            <div className="gg-track-badge">
              <i className="fa-solid fa-truck-fast" />
            </div>
            <h6>Order on the way</h6>
            <p>Arriving in 20 mins</p>
          </div>

          <div className="gg-track-steps">
            <div className="gg-track-step is-done">
              <span className="gg-track-step__dot">
                <i className="fa-solid fa-check" />
              </span>
              <span>Confirmed</span>
            </div>
            <div className="gg-track-step__line is-done" />
            <div className="gg-track-step is-active">
              <span className="gg-track-step__dot">
                <i className="fa-solid fa-motorcycle" />
              </span>
              <span>Out for delivery</span>
            </div>
            <div className="gg-track-step__line" />
            <div className="gg-track-step">
              <span className="gg-track-step__dot" />
              <span>Delivered</span>
            </div>
          </div>

          {/* Stylized local route map */}
          <div className="gg-track-map">
            <svg viewBox="0 0 220 130" className="gg-track-map__svg" preserveAspectRatio="none">
              <rect width="220" height="130" fill="#faf7f2" />
              <path d="M0 30 L220 18 M0 82 L220 70 M48 0 L34 130 M130 0 L146 130 M184 0 L174 130" stroke="#ebe5db" strokeWidth="6" fill="none" />
              <path d="M38 102 Q 86 88, 108 58 T 168 34" stroke="#ff5917" strokeWidth="3.5" strokeDasharray="5 4" fill="none" strokeLinecap="round" />
              <circle cx="38" cy="102" r="5" fill="#1f2937" />
            </svg>
            <span className="gg-track-map__pin">
              <i className="fa-solid fa-location-dot" />
            </span>
            <span className="gg-track-map__rider">
              <i className="fa-solid fa-motorcycle" />
            </span>
          </div>

          <div className="gg-track-footer-card">
            <i className="fa-solid fa-leaf" />
            <span>Freshness on the way!</span>
          </div>
        </div>
      </div>

      {/* Front Phone: GauGram App Home & Quick Order Screen */}
      <div className="gg-phone gg-phone--front">
        <div className="gg-phone__notch" />
        <div className="gg-phone__status">
          <span>9:41</span>
          <span className="gg-phone__status-icons">
            <i className="fa-solid fa-signal" />
            <i className="fa-solid fa-wifi" />
            <i className="fa-solid fa-battery-full" />
          </span>
        </div>

        <div className="gg-app-ui">
          {/* App Top Bar */}
          <div className="gg-app-ui__header">
            <span className="gg-app-ui__menu" aria-hidden="true">
              <i className="fa-solid fa-bars" />
            </span>
            <div className="gg-app-ui__brand">
              <BrandMark className="gg-app-ui__mark" />
              <div>
                <strong>GauGram</strong>
                <span>&mdash; Dairy &amp; Bakery &mdash;</span>
              </div>
            </div>
            <span className="gg-app-ui__cart" aria-label={`Cart items: ${cartBadge}`}>
              <i className="fa-solid fa-cart-shopping" />
              <em>{cartBadge}</em>
            </span>
          </div>

          {/* Search Pill */}
          <div className="gg-app-ui__search">
            <i className="fa-solid fa-magnifying-glass" />
            <span>Search fresh products...</span>
          </div>

          {/* Interactive Category Tabs */}
          <div className="gg-app-ui__tabs" role="tablist" aria-label="App product categories">
            {(
              [
                ["dairy", "Dairy"],
                ["bakery", "Bakery"],
                ["sweets", "Sweets"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={activeTab === key}
                className={`gg-app-ui__tab ${activeTab === key ? "is-active" : ""}`}
                onClick={() => setActiveTab(key)}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Top 2 Product Grid */}
          <div className="gg-app-ui__grid">
            {topTwo.map((item) => (
              <div key={item.id} className="gg-app-card">
                <div className="gg-app-card__img">
                  <SafeImage
                    src={item.image}
                    alt={item.name}
                    width={96}
                    height={72}
                    sizes="96px"
                    style={{ objectFit: "cover", width: "100%", height: "100%" }}
                  />
                </div>
                <p className="gg-app-card__title">{item.name}</p>
                <span className="gg-app-card__price">
                  {formatPrice(item.price)} / {item.unitLabel}
                </span>
                <button
                  type="button"
                  className="gg-app-card__add"
                  onClick={() => setCartBadge((c) => c + 1)}
                >
                  Add +
                </button>
              </div>
            ))}
          </div>

          {/* Featured Horizontal Card */}
          {featured && (
            <div className="gg-app-featured">
              <div className="gg-app-featured__img">
                <SafeImage
                  src={featured.image}
                  alt={featured.name}
                  width={68}
                  height={58}
                  sizes="68px"
                  style={{ objectFit: "cover", width: "100%", height: "100%" }}
                />
              </div>
              <div className="gg-app-featured__info">
                <p className="gg-app-card__title">{featured.name}</p>
                <span className="gg-app-card__price">
                  {formatPrice(featured.price)} / {featured.unitLabel}
                </span>
              </div>
              <button
                type="button"
                className="gg-app-card__add gg-app-card__add--inline"
                onClick={() => setCartBadge((c) => c + 1)}
              >
                Add +
              </button>
            </div>
          )}

          {/* App Bottom Tab Navigation */}
          <div className="gg-app-ui__nav" aria-hidden="true">
            <span className="is-active">
              <i className="fa-solid fa-house" />
              <em>Home</em>
            </span>
            <span>
              <i className="fa-regular fa-clipboard" />
              <em>Orders</em>
            </span>
            <span>
              <i className="fa-solid fa-tag" />
              <em>Offers</em>
            </span>
            <span>
              <i className="fa-regular fa-user" />
              <em>Account</em>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
