# PERFORMANCE_OPTIMIZATION_PHASE_1.md — GauGram Dairy & Bakery

> **Phase:** Phase 1 — Frontend CSS Scoping, Image Optimization, Raw `<img>` Cleanup, & Dashboard Shell Persistence  
> **Scope Compliance:** Minimal, production-safe changes only. Zero npm packages installed/updated/removed. Zero database schema, API response contract, environment variable, or production DB data changes.

---

## 1. Summary of Changes by Task

### Task 1 — Scope Template CSS (Exclude Storefront CSS from `/dashboard/*`)
- **Removed `<TemplateStyles />` from `src/app/layout.tsx`** so `/dashboard/*` routes no longer download or parse 8 render-blocking storefront stylesheets (`bootstrap.min.css`, `fontawesome/all.min.css`, `styles.css`, `animate.min.css`, `owl.carousel.min.css`, `swiper-bundle.min.css`, `default.css`, `responsive.css`) or external storefront Google Fonts. Kept favicon `<link rel="icon" ...>` in root `<head>` for all routes.
- **Scoped `<TemplateStyles />`** to:
  - `src/app/(site)/layout.tsx` (all public storefront pages)
  - `src/app/(auth)/layout.tsx` *(newly created)* (preserves Bootstrap, FontAwesome, and `styles.css` styling on `/login`, `/signup`, `/forgot-password`, and `/reset-password/[token]`)
  - `src/app/not-found.tsx` (preserves `.nf-shell`, `.dark-logo`/`.white-logo`, and FontAwesome icons on 404)
- **Updated `src/components/layout/TemplateStyles.tsx`**:
  - Added React 19 `precedence="default"` to `<link rel="stylesheet">` tags so nested layouts hoist and deduplicate stylesheets cleanly into `<head>`.
  - Removed `/assets/vendor/OwlCarousel/owl.carousel.min.css` (**3.3 KB raw / 1.0 KB gzip**) after verifying Owl Carousel JS is not loaded anywhere in the project and all carousels use Swiper (`TemplateCarousel`).
  - Removed `/assets/vendor/swiper/swiper-bundle.min.css` (**18.0 KB raw / 4.7 KB gzip**) after verifying `TemplateCarousel.tsx` already bundles `"swiper/css"`, `"swiper/css/navigation"`, and `"swiper/css/pagination"` and no other file references custom Swiper CSS.
  - Preserved FontAwesome (`all.min.css`) across storefront, auth, and 404 routes where `fa-*` icons are used.
- **Updated `src/styles/dashboard.css`**:
  - Added self-contained `.dashboard-root .logo .dark-logo` / `.white-logo` visibility rules (which previously relied on lines 256–270 of storefront `public/assets/css/styles.css`) so the dashboard sidebar logo theme switching works independently without loading storefront CSS.

### Task 2 — Optimize Large Actively Used Images
- Inspected all prioritized assets in `public/assets/images/` and verified actual references across `src/` and `public/assets/css/`:
  - Converted all **4 actively used `AboutSection` PNGs** (`aboutShape1_1.png` through `aboutShape1_4.png`) to WebP via the existing `sharp` runtime in `node_modules` (`quality: 82`, `alphaQuality: 90`, `effort: 6`), preserving exact pixel dimensions and alpha transparency. Updated references in `src/components/home/AboutSection.tsx` (without adding HTML `width`/`height` attributes, because `responsive.css` sets `height: 100%` on `.shape1 img`/`.shape3 img` and relies on `width: auto` scaling, and all 4 shapes are `position: absolute` so they cause zero CLS).
  - Converted **2 actively used CSS background images** (`banner/download2.jpg` and `media/pattern-4.png`) to WebP preserving exact dimensions/transparency, and updated `public/assets/css/styles.css` (lines 966 & 2778).
  - Kept original source image files on disk (zero broken external/cached references; browsers only download the `.webp` files referenced in code/CSS).

### Task 3 — Fix Raw `<img>` Usage
- **`src/components/home/FoodMenuSection.tsx`**: Replaced raw `<img>` tags for category tab icons (`40x40`) and menu product thumbnails (`92x92`) with the existing `SafeImage` (`next/image`) component, adding explicit `width`, `height`, and `sizes` attributes (automatically lazy-loaded by `next/image`).
- **`src/app/(site)/shop/[id]/page.tsx`**: Replaced the main product raw `<img>` with the already-imported `SafeImage` (`width={540} height={540} sizes="(max-width: 991px) 100vw, 540px" priority`) so the above-the-fold LCP product image is optimized by Next.js **without** lazy-loading and with explicit dimensions to prevent CLS.
- **`src/components/products/ProductCard.tsx`**: Added responsive `sizes` props to existing `SafeImage` product thumbnails (`grid` and `carousel` variants), and added explicit `width`, `height`, `loading="lazy"`, and `decoding="async"` to decorative `circleShape.png` (`174x174`) and `fire.png` (`300x28`) elements.
- **`src/components/home/TeamSection.tsx`**: Added explicit `width={300} height={28} loading="lazy" decoding="async"` to decorative `fire.png`.
- **`src/components/dashboard/Sidebar.tsx`**: Added proportional explicit `height={66}` / `height={68}` alongside `width={200}` on sidebar logo images (`440x145` and `440x149`) to prevent CLS.

### Task 4 — Eliminate Dashboard Shell Remounting & Duplicate Notification Polling
- **`src/components/dashboard/DashboardShell.tsx`**:
  - Added `DashboardShellContext` and exported `DashboardLayoutShell` to mount the persistent `.dashboard-root`, `<Sidebar>`, mobile overlay, `.dashboard-main`, and `<DashboardHeader>` **once** in `src/app/dashboard/layout.tsx`.
  - Kept `DashboardShell({ title, children })` backwards-compatible for all 38 dashboard pages (including dynamic titles like customer names and order numbers): when inside `DashboardLayoutShell`, it syncs the page `title` via context and renders `<>{children}</>` directly — preventing double-rendering and eliminating Sidebar/Header remounting across all dashboard navigations.
- **`src/app/dashboard/layout.tsx`**: Wrapped `{children}` inside `<DashboardAuthGuard><DashboardLayoutShell>{children}</DashboardLayoutShell></DashboardAuthGuard>` so auth gating, role checks, and shell persistence all stay intact.
- **`src/components/dashboard/DashboardHeader.tsx` & `src/app/dashboard/page.tsx`**:
  - Removed `<OrderNotificationPoller />` from `src/app/dashboard/page.tsx` (which previously ran a competing 20s polling loop alongside `DashboardHeader`'s 30s loop).
  - Consolidated unread new-order toast alerts into `DashboardHeader`'s single 30s polling loop (scoped to counter/admin staff roles only, preserving farmer behavior).
  - Added `document.visibilityState === "visible"` checks and a `visibilitychange` listener so background polling pauses automatically when the browser tab is hidden and refreshes when returning to the tab.
  - Resolved two pre-existing `react-hooks/set-state-in-effect` ESLint errors in `DashboardHeader.tsx`.

---

## 2. Complete List of Changed & Created Files

| File Path | Change Type | Summary |
| :--- | :--- | :--- |
| `src/components/layout/TemplateStyles.tsx` | Modified | Removed unused `owl.carousel.min.css` and duplicate `swiper-bundle.min.css`; added React 19 `precedence="default"`; moved favicon to root layout |
| `src/app/layout.tsx` | Modified | Removed global `<TemplateStyles />` from root `<head>`; retained `<link rel="icon" ...>` |
| `src/app/(site)/layout.tsx` | Modified | Mounted `<TemplateStyles />` for storefront pages |
| `src/app/(auth)/layout.tsx` | **Created** | Mounted `<TemplateStyles />` for authentication pages |
| `src/app/not-found.tsx` | Modified | Mounted `<TemplateStyles />` for 404 page |
| `src/styles/dashboard.css` | Modified | Added self-contained `.dashboard-root .logo` dark/light logo rules |
| `src/components/home/AboutSection.tsx` | Modified | Switched `aboutShape1_1..1_4` to `.webp` (preserving intrinsic auto-width CSS scaling) |
| `public/assets/css/styles.css` | Modified | Updated `download2.jpg` -> `download2.webp` and `pattern-4.png` -> `pattern-4.webp` |
| `public/assets/images/about/aboutShape1_1.webp` | **Created** | WebP conversion of `aboutShape1_1.png` (`2000x1771`, alpha) |
| `public/assets/images/about/aboutShape1_2.webp` | **Created** | WebP conversion of `aboutShape1_2.png` (`505x494`, alpha) |
| `public/assets/images/about/aboutShape1_3.webp` | **Created** | WebP conversion of `aboutShape1_3.png` (`854x657`, alpha) |
| `public/assets/images/about/aboutShape1_4.webp` | **Created** | WebP conversion of `aboutShape1_4.png` (`505x494`, alpha) |
| `public/assets/images/banner/download2.webp` | **Created** | WebP conversion of `download2.jpg` (`1500x553`) |
| `public/assets/images/media/pattern-4.webp` | **Created** | WebP conversion of `pattern-4.png` (`1360x967`, alpha) |
| `src/components/home/FoodMenuSection.tsx` | Modified | Replaced raw `<img>` with `SafeImage` (`40x40` tabs, `92x92` menu items) |
| `src/app/(site)/shop/[id]/page.tsx` | Modified | Replaced raw `<img>` with `SafeImage` (`540x540`, `priority`) |
| `src/components/products/ProductCard.tsx` | Modified | Added `sizes` to `SafeImage`; added `width`/`height`/`loading="lazy"`/`decoding="async"` to decorative images |
| `src/components/home/TeamSection.tsx` | Modified | Added `width`/`height`/`loading="lazy"`/`decoding="async"` to `fire.png` |
| `src/components/dashboard/DashboardShell.tsx` | Modified | Added `DashboardShellContext` + `DashboardLayoutShell`; `DashboardShell` syncs title without remounting chrome |
| `src/app/dashboard/layout.tsx` | Modified | Mounted `DashboardLayoutShell` inside `DashboardAuthGuard` |
| `src/app/dashboard/page.tsx` | Modified | Removed duplicate `<OrderNotificationPoller />` |
| `src/components/dashboard/DashboardHeader.tsx` | Modified | Consolidated new-order toast alerts, added tab-visibility polling pause, fixed `set-state-in-effect` lint errors |
| `src/components/dashboard/Sidebar.tsx` | Modified | Added explicit `height` attributes to sidebar logos |

---

## 3. Measurable Before / After Asset Sizes

### A. Render-Blocking External Template CSS (`TemplateStyles.tsx`)
| Route Scope | Before (Raw / Gzip) | After (Raw / Gzip) | Savings |
| :--- | ---: | ---: | ---: |
| **Dashboard Routes (`/dashboard/*`)** | 437.2 KB / 74.0 KB (8 requests + Google Fonts) | **0.0 KB / 0.0 KB (0 requests)** | **-100% (-437.2 KB raw / -74.0 KB gzip)** |
| **Storefront / Auth Routes** | 437.2 KB / 74.0 KB (8 requests) | **415.9 KB / 68.3 KB (6 requests)** | **-21.3 KB raw / -5.7 KB gzip (-2 HTTP requests)** |

### B. Converted Raster Image Assets (`public/assets/images/`)
| Asset | Dimensions & Alpha | Before | After (`.webp`) | Reduction |
| :--- | :--- | ---: | ---: | ---: |
| `about/aboutShape1_1` | `2000x1771` (alpha) | 1,773.5 KB | **245.0 KB** | **-86.2%** |
| `about/aboutShape1_2` | `505x494` (alpha) | 414.5 KB | **31.9 KB** | **-92.3%** |
| `about/aboutShape1_3` | `854x657` (alpha) | 702.7 KB | **64.0 KB** | **-90.9%** |
| `about/aboutShape1_4` | `505x494` (alpha) | 443.8 KB | **46.8 KB** | **-89.5%** |
| `banner/download2` | `1500x553` (opaque) | 248.8 KB | **40.1 KB** | **-83.9%** |
| `media/pattern-4` | `1360x967` (alpha) | 227.5 KB | **42.3 KB** | **-81.4%** |
| **Total (6 actively used assets)** | — | **3,810.7 KB (3.72 MB)** | **470.1 KB (0.46 MB)** | **-87.7% (-3.34 MB)** |

### C. Dashboard Navigation & Polling Overhead
- **Sidebar & Header Remounts per Route Click:** Reduced from **1 full remount + 2 immediate notification API calls per navigation** to **0 remounts / 0 extra API calls**.
- **Active Polling Timers on `/dashboard`:** Reduced from **2 concurrent timers** (`20s` + `30s`, never pausing when hidden) to **1 timer** (`30s`, automatically paused when tab is hidden).

---

## 4. Validation Results

| Check | Command | Result |
| :--- | :--- | :--- |
| **TypeScript Type Check** | `npx tsc --noEmit` | **PASS** — Exit code `0`, 0 errors |
| **Targeted ESLint (all 15 changed `.ts`/`.tsx` files)** | `npx eslint ...` | **PASS** — Exit code `0`, **0 errors** (13 pre-existing warnings: `@next/next/no-img-element` on small decorative/logo `<img>` tags and `@next/next/no-page-custom-font` in `TemplateStyles.tsx`) |
| **Production Build** | `npm run build` | **PASS** — Exit code `0`, Turbopack compiled in `35.9s`, TypeScript finished in `44s`, generated `97/97` pages in `6.0s` with 0 warnings/errors |
| **Reference Verification** | PowerShell grep across `src/` and active CSS | **PASS** — 0 remaining active references to `owl.carousel.min.css`, `swiper-bundle.min.css`, `aboutShape1_1..1_4.png`, `download2.jpg`, or `pattern-4.png` |

---

## 5. Unresolved Issues & Manual Verification Notes

1. **Automated Browser Runtime Inspection Unavailable:** Because the Chrome DevTools MCP server is unavailable in this environment, live browser rendering (hydration warnings, visual carousel transitions, sidebar toggle, light/dark logo toggle) could not be programmatically inspected via headless Chrome. Please do a quick visual smoke test in your browser on `/`, `/shop`, `/shop/[id]`, `/login`, `/dashboard`, and navigating between `/dashboard/orders` and `/dashboard/products`.
2. **Pre-Existing Next/Image Aspect-Ratio Console Warning (Observed in Dev Logs):** Dev server logs showed a pre-existing browser warning for CMS banner images hosted on ImageKit (`aboutShape1_1` / `product-21`) where CSS overrides one dimension (`width` or `height`) on `next/image`. That is controlled by banner CSS and CMS-uploaded slides and can be addressed cleanly in a later phase.
3. **Remaining Phase 2+ Bottlenecks (Out of Scope for Phase 1):** Server-side HTTP self-loopbacks on `/`, `force-dynamic` on `(site)/layout.tsx`, missing MongoDB compound indexes, 28-query `/api/analytics/dashboard-stats`, unscoped `GET /api/customers` balances, `/shop` double-fetch, and `next/dynamic` code-splitting for `recharts` remain queued for Phase 2+.

---

## 6. Optimizations Intentionally Skipped in Phase 1 (and Why)

- **`public/assets/images/main-slider/shap1.svg` (5.2 MB):** Verified **already unused** — `public/assets/css/styles.css:287–292` already replaced it with `hero-glow.webp` (12.7 KB), and line 287 is only a comment. Left untouched (not blindly converted to raster and not deleted).
- **`public/assets/images/main-slider/bg4.png` (2.04 MB) & `bg1.png` (1.99 MB):** Verified **unreferenced in `src/` and active CSS** (`bg1.png` is referenced only in unused `sty.css`). Not deleted in Phase 1 in case any MongoDB CMS `homepage_banners` record references those URLs.
- **Original `.png`/`.jpg` Files for Converted Assets:** Retained on disk alongside the new `.webp` files as a zero-risk fallback for any cached or external references.
- **Google Fonts Migration to `next/font/google` & `next.config.ts` AVIF/WebP Config:** Deferred so Phase 1 stays strictly focused on the 4 requested tasks with zero unexpected typography or image-config side effects.
- **Deleting `OrderNotificationPoller.tsx`:** File retained untouched so no external import can break; it is simply no longer mounted on `src/app/dashboard/page.tsx`.

---

*Phase 1 is complete and verified. Awaiting your approval before starting Phase 2.*
