# PERFORMANCE_AUDIT.md — GauGram Dairy & Bakery Complete Performance Audit

> **Audit Mode:** Read-only inspection, static code analysis, MongoDB schema/query review, asset profiling, and production build measurement (`npm run build`).  
> **Code Changes Made:** None. All findings below are verified directly against source files and Next.js 16 production build artifacts (`.next/`).  
> **Database Context:** Production/development database runs on remote **MongoDB Atlas** (`ac-yotmzud-shard-00-02.oejjp7o.mongodb.net`), which makes sequential queries, unindexed collection scans, and server-side HTTP loopback waterfalls dramatically more expensive due to network round-trip latency (RTT).

---

## Executive Summary

Your application feels slow across both the storefront and the dashboard due to **four compounding architectural bottlenecks**:

1. **Server-Side Self-HTTP Loopback Waterfalls & Zero Caching (`force-dynamic`):** Every public storefront page (`(site)/*`) is forced to render dynamically on every request (`src/app/(site)/layout.tsx`), and Server Components fetch data by making **HTTP loopback calls (`fetchApi()` -> `http://.../api/...`)** back into Next.js instead of reading MongoDB directly or using Next.js `unstable_cache` / `revalidateTag`. A single load of `/` triggers **17 server-side HTTP self-requests** (including **4 identical fetches to `/api/cms/homepage`** and **2 identical fetches to `/api/settings/public`**) across multiple sequential waves.
2. **Heavy Render-Blocking CSS & Unoptimized Multi-Megabyte Images:** `src/app/layout.tsx` loads `<TemplateStyles />` globally across **every route** (including `/dashboard/*` and `/(auth)/*`), blocking first paint with **8 external stylesheets (437.3 KB raw / 74.0 KB gzipped)** plus Google Fonts and FontAwesome webfonts (~622 KB). Meanwhile, `public/assets/images/` contains **12.33 MB of unoptimized PNGs** and a **5.2 MB SVG** (`shap1.svg`), and **45 raw `<img>` tags** bypass Next.js Image optimization (only 1 file imports `next/image`).
3. **Dashboard Shell Remounting, Dual Polling, & 28-Query Analytics Endpoint:** `<DashboardShell>` is rendered inside individual pages rather than `src/app/dashboard/layout.tsx`, causing `Sidebar` and `DashboardHeader` to unmount/remount on every click and re-fire 2 notification API calls immediately, on top of competing 20s and 30s `setInterval` pollers. Meanwhile, `GET /api/analytics/dashboard-stats` executes **28 MongoDB queries/aggregations in 2 sequential waves**, and `GET /api/customers` runs **full-database Khata aggregations** on every paginated request.
4. **Missing MongoDB Indexes & Zero Code-Splitting (`next/dynamic`):** Key collections (`MilkCollection`, `Order`, `Customer`, `Farmer`, `Employee`, `Blog`, `Notification`) lack indexes matching their hottest query predicates, causing collection scans on MongoDB Atlas. On the frontend, **0 components use `next/dynamic`**, resulting in **two 393.6 KB `recharts/d3` chunks** and a **102.1 KB `swiper` chunk** eagerly bundled.

---

# 1. Next.js Performance Audit

### Issue 1.1 — 17 Self-HTTP Loopback Requests & Sequential Waves on Homepage (`/`)
- **Exact File Path(s):**
  - `src/app/(site)/layout.tsx` (lines 19, 28)
  - `src/app/(site)/page.tsx` (lines 35, 59–82)
  - `src/components/home/AboutSection.tsx` (line 16)
  - `src/components/home/OfferSection.tsx` (line 10)
  - `src/components/home/DownloadSection.tsx` (line 4)
  - `src/lib/services/cms.ts`, `src/lib/services/products.ts`, `src/lib/services/public-settings.ts`
- **Root Cause:** Server Components call `fetchApi(...)` (`src/lib/api.ts`), which issues full HTTP requests back to the Next.js server's own `/api/*` endpoints over TCP/TLS, passing through `src/proxy.ts` and serializing/deserializing JSON on every call. Worse, `HomePage` calls `getHomepageSettings()` in `loadHomeData()`, and then three child async Server Components (`AboutSection`, `OfferSection`, `DownloadSection`) each independently call `getHomepageSettings()` again after `loadHomeData()` resolves, while `layout.tsx` and `HomePage` both call `getPublicSettings()`.
- **How It Affects Performance:** Adds massive TTFB latency (17 loopback HTTP calls + 4 duplicate `/api/cms/homepage` calls + 2 duplicate `/api/settings/public` calls + 2 separate `/api/products` queries) in 3 sequential waves on every single `/` request.
- **Recommended Solution:** Create direct server-side DB query functions wrapped in React `cache()` (for per-request deduplication) and Next.js `unstable_cache` with tags (`['homepage', 'products', 'settings', 'cms']`) invalidated via `revalidateTag()` inside admin write routes (`PUT/POST/DELETE`). Pass `homepage` data from `HomePage` as props into `AboutSection`, `OfferSection`, and `DownloadSection`.
- **Priority:** **Critical**
- **Estimated Improvement:** 60–85% reduction in Homepage TTFB (eliminating 17 HTTP loopback hops and 5 duplicate fetches per request; near-instant cached renders on repeat hits).

### Issue 1.2 — Global `force-dynamic` on Public Layout Forces All 20 Storefront Routes to SSR on Every Hit
- **Exact File Path(s):**
  - `src/app/(site)/layout.tsx` (line 19: `export const dynamic = "force-dynamic"`)
  - `src/app/(site)/page.tsx` (line 35), `src/app/(site)/about/page.tsx` (line 10), `src/app/(site)/blog/page.tsx` (line 10), `src/app/(site)/shop/[id]/page.tsx` (line 13), `src/app/(site)/checkout/page.tsx` (line 17 — invalid inside `"use client"`)
- **Root Cause:** `force-dynamic` was added to `(site)/layout.tsx` so edits to `Settings` wouldn't stay frozen from build time. Because it sits on the layout, Next.js build output confirms **all 20 storefront routes** (including `/terms`, `/privacy-policy`, `/faq`, `/about`, `/careers`, `/press`, `/cookies`, `/returns`, `/refund-policy`) render as `ƒ Dynamic` on every request.
- **How It Affects Performance:** Prevents full-route caching and CDN/ISR edge serving. Even static legal pages hit MongoDB Atlas on every page load.
- **Recommended Solution:** Replace `force-dynamic` on `(site)/layout.tsx` and static/CMS pages with time-based ISR (`export const revalidate = 60` or `300`) combined with on-demand `revalidateTag('settings')` / `revalidateTag('cms')` when admins save settings or CMS sections. Remove the invalid `export const dynamic` from Client Component `src/app/(site)/checkout/page.tsx`.
- **Priority:** **Critical**
- **Estimated Improvement:** Converts ~15+ public routes from dynamic DB-bound renders to cached ISR responses, cutting server response time to <50ms on cache hits.

### Issue 1.3 — Duplicate `getProduct(id)` HTTP Loopback Call on Product Detail Page
- **Exact File Path(s):** `src/app/(site)/shop/[id]/page.tsx` (lines 29 & 45)
- **Root Cause:** Both `generateMetadata()` and `ProductDetailPage()` call `await getProduct(id)`. Because `getProduct` uses `fetchApi` (uncached in Next.js 16) and is not wrapped in `React.cache()`, the product is fetched twice sequentially over HTTP before HTML streams.
- **How It Affects Performance:** Doubles server latency and DB load for every product detail view.
- **Recommended Solution:** Wrap a direct DB product getter in `React.cache(async (id: string) => ...)` so `generateMetadata` and the page component share a single query per request.
- **Priority:** **High**
- **Estimated Improvement:** ~40–50% faster TTFB on `/shop/[id]`.

### Issue 1.4 — Zero Code-Splitting (`next/dynamic` = 0 across Entire Codebase)
- **Exact File Path(s):**
  - `src/components/dashboard/DashboardAnalytics.tsx` (lines 6–7: static imports of `RevenueChart`, `CategoryPieChart`)
  - `src/app/dashboard/expenses/page.tsx`, `src/app/dashboard/profit-loss/page.tsx` (static `recharts` imports)
  - `src/components/ui/TemplateCarousel.tsx` (static `swiper` import)
  - `src/components/layout/SiteLayout.tsx` (lines 9–10: static `MobileNav`, `CartDrawer`)
  - `src/components/layout/Header.tsx` (line 14: static `SearchModal`)
- **Root Cause:** Heavy interactive libraries (`recharts`, `swiper`) and hidden overlays (`CartDrawer`, `SearchModal`, `MobileNav`, `LedgerPaymentDialog`) are statically imported into initial route chunks.
- **How It Affects Performance:** Production build confirms **two 393.6 KB (111 KB gzip) `recharts/d3` chunks** and a **102.1 KB (30 KB gzip) `swiper` chunk** eagerly parsed on initial load, increasing Total Blocking Time (TBT) and delaying interactivity (INP).
- **Recommended Solution:** Lazy-load `RevenueChart`, `CategoryPieChart`, `SearchModal`, `CartDrawer` (when closed), `LedgerPaymentDialog`, and below-the-fold carousels with `next/dynamic(..., { ssr: false })` or skeleton fallbacks.
- **Priority:** **High**
- **Estimated Improvement:** Reduces initial JS parse/download by ~110–220 KB gzipped on dashboard analytics pages and ~30–40 KB gzipped on storefront routes.

### Issue 1.5 — Excessive `"use client"` Usage (52/67 Pages, 61/73 Components)
- **Exact File Path(s):**
  - `src/components/layout/SiteLayout.tsx` (wraps entire storefront children in a Client Component)
  - `src/components/layout/Footer.tsx` (entirely `"use client"` just to read `usePublicSettings()` even though `layout.tsx` already fetched settings on the server!)
  - `src/app/(site)/shop/page.tsx` -> `src/components/shop/ShopView.tsx` (100% client-fetched shop catalog)
  - `src/components/home/BlogSection.tsx`, `CategorySection.tsx`, `BestSellingSection.tsx`, `TeamSection.tsx`, `FarmersSection.tsx`, `TestimonialsSection.tsx` (all `"use client"` solely because they render `TemplateCarousel`)
- **Root Cause:** Layout wrappers and data-fetching pages are marked `"use client"` at too high a level in the component tree.
- **How It Affects Performance:** Increases client JS bundle hydration work, delays First Contentful Paint on client-fetched pages like `/shop`, and forces unnecessary client-side waterfalls.
- **Recommended Solution:** Make `Footer` a Server Component receiving `settings` as props; fetch initial `/shop` products and categories on the server in `src/app/(site)/shop/page.tsx` and pass as `initialProducts`/`initialCategories` into `ShopView`; isolate `"use client"` strictly to interactive islands (`CartDrawer`, `MobileNavToggle`, `TemplateCarousel`).
- **Priority:** **High**
- **Estimated Improvement:** Eliminates blank-spinner client waterfall on `/shop` and trims storefront hydration JS.

---

# 2. JavaScript Performance Audit

### Issue 2.1 — Monolithic Client Page Components (Up to 770 Lines / 29.8 KB Source)
- **Exact File Path(s):**
  - `src/app/dashboard/pos/page.tsx` (770 lines, 29.8 KB — 25+ `useState` hooks in one component)
  - `src/app/dashboard/customer-ledger/[id]/page.tsx` (532 lines, 19.8 KB)
  - `src/app/dashboard/milk-collection/page.tsx` (498 lines, 19.2 KB)
  - `src/app/dashboard/expenses/page.tsx` (463 lines, 16.9 KB)
  - `src/components/dashboard/DashboardAnalytics.tsx` (440 lines, 16.2 KB)
- **Root Cause:** Form inputs, search state, modal dialogs, tables, and summary calculations all live in a single top-level client component.
- **How It Affects Performance:** Every single keystroke in the POS search box, discount field, or quick-sale note triggers a full re-render of the entire 770-line component (including the product grid, cart lines, and recent orders table), degrading INP/typing responsiveness on slower shop PCs.
- **Recommended Solution:** Split `PosPage` into memoized subcomponents (`PosProductCatalog`, `PosCartPanel`, `QuickSaleTab`, `RecentPosOrders`) so typing in a form field only re-renders its local subtree.
- **Priority:** **Medium**
- **Estimated Improvement:** Smoother keystroke and cart-update INP in POS and ledger screens.

### Issue 2.2 — Redundant Re-Renders on Mount Across Every `ProductCard` & `Header`
- **Exact File Path(s):**
  - `src/components/products/ProductCard.tsx` (lines 21–22: `useMounted()` + `useWishlistStore((s) => s.has(product._id))`)
  - `src/components/layout/Header.tsx` (lines 35, 37, 52–58)
- **Root Cause:**
  1. Each `ProductCard` invokes `useMounted()`, creating its own `useState(false)` + `useEffect(() => setMounted(true), [])`. When 12–30 cards render on `/` or `/shop`, React schedules 12–30 extra state updates and re-renders immediately post-hydration.
  2. `useWishlistStore((s) => s.has(product._id))` checks membership on every wishlist change across all mounted cards.
  3. `Header.tsx` runs `useEffect` reading `localStorage.getItem("theme-mode")` and calling `setDarkMode`, even though `layout.tsx` already applied the theme before paint.
- **How It Affects Performance:** Unnecessary post-hydration re-render storms and main-thread work during page startup.
- **Recommended Solution:** Use a single shared hydration state (or `useSyncExternalStore` with server snapshot `false` and client snapshot `true`) instead of per-card `useState`/`useEffect` in `useMounted.ts`. Subscribe directly to `useWishlistStore((s) => s.items.some((i) => i._id === product._id))`.
- **Priority:** **Medium**
- **Estimated Improvement:** Removes 12–30+ redundant post-hydration re-renders on `/` and `/shop`.

### Issue 2.3 — Unnecessary Background Polling Intervals That Never Pause on Hidden Tabs
- **Exact File Path(s):**
  - `src/components/dashboard/DashboardHeader.tsx` (line 93: `setInterval(..., 30000)` calling 2 endpoints)
  - `src/components/dashboard/OrderNotificationPoller.tsx` (line 40: `setInterval(..., 20000)` calling `/api/notifications?unread=true&all=true`)
- **Root Cause:** On `/dashboard`, **both** pollers run concurrently (5 API calls per minute per open tab) and neither checks `document.visibilityState === "visible"`.
- **How It Affects Performance:** Constant background network, CPU, and MongoDB Atlas query load even when the admin's browser tab is minimized or inactive; duplicates notification fetching between header and poller.
- **Recommended Solution:** Merge both into a single shared notification SWR hook with `refreshInterval: 30_000`, `refreshWhenHidden: false`, and `dedupingInterval: 15_000` (returning both unread count and recent unread notifications in one endpoint).
- **Priority:** **High**
- **Estimated Improvement:** Cuts dashboard background notification requests by ~66–80% and eliminates idle-tab DB load.

### Issue 2.4 — ScrollReveal Hides Above-the-Fold Hero Content & Leaks Styles on Navigation
- **Exact File Path(s):** `src/components/layout/ScrollReveal.tsx` (lines 9–61)
- **Root Cause:** On mount, `ScrollReveal` queries all `.wow` elements (including `HeroBanner`'s `<h1>`, subtitle, and description!) and sets `el.style.visibility = "hidden"`, then waits for `IntersectionObserver` to reveal them. It also injects a `<style>` tag into `<head>` via JS, and only executes on initial layout mount (`[]` deps) rather than per route.
- **How It Affects Performance:** Artificially delays FCP/LCP of hero text until JS hydrates and `IntersectionObserver` fires, and causes visible flashing on page load.
- **Recommended Solution:** Remove `.wow` classes from above-the-fold hero elements so hero text paints immediately on SSR HTML; move keyframes into CSS (`globals.css`) instead of injecting `<style>` tags via JS.
- **Priority:** **Medium**
- **Estimated Improvement:** Faster perceived FCP/LCP for above-the-fold hero text.

### Issue 2.5 — 14 Unused / Legacy Dependencies in `package.json`
- **Exact File Path(s):** `package.json` (lines 13–32), `src/lib/utils.ts` (line 3: type-only `AxiosError` import)
- **Root Cause:** `@radix-ui/*` (10 packages), `react-hook-form`, `@hookform/resolvers`, `zod`, and `framer-motion` have **0 imports** across `src/`. `axios` has only 1 type-only import (`import type { AxiosError }`).
- **How It Affects Performance:** Slows `npm install`, bloats `node_modules`, increases Turbopack/TypeScript resolution overhead, and risks accidental imports of heavy unused libraries.
- **Recommended Solution:** Audit and remove unused packages (when approved) and replace the single `AxiosError` type in `src/lib/utils.ts` with a lightweight local interface.
- **Priority:** **Low**
- **Estimated Improvement:** Cleaner dependency graph and faster install/typecheck times (minimal runtime impact since unused packages are tree-shaken).

---

# 3. API Performance Audit

### Issue 3.1 — `GET /api/analytics/dashboard-stats` Runs 28 MongoDB Queries in 2 Sequential Waves
- **Exact File Path(s):** `src/app/api/analytics/dashboard-stats/route.ts` (lines 48–113, 135–252, 308–312)
- **Root Cause:**
  - Wave 1 (`Promise.all`, lines 135–252) runs **18 DB operations**, including `periodMoney(today, now)` (3 aggregations), a double-`$lookup` `salesByCategory` pipeline (`orders -> products -> categories`), and 3 populated `find()` queries.
  - Wave 2 (`Promise.all`, lines 308–312) waits for Wave 1 to finish before running **10 more DB operations**: `periodMoney(month)` (3 aggregations), `periodMoney(previousMonth)` (3 aggregations), and `outstanding()` (5 aggregations across `CustomerDelivery`, `CustomerPayment` twice, `MilkCollection`, and `FarmerPayment`).
  - Furthermore, `Order`, `Expense`, and `MilkCollection` are each aggregated **3 to 5 separate times** for overlapping time ranges.
- **How It Affects Performance:** Slows `/dashboard` load significantly (especially over MongoDB Atlas RTT) and spikes database CPU on every dashboard visit.
- **Recommended Solution:**
  1. Combine Wave 1 and Wave 2 into a single `Promise.all` (when `canSeeMoney` is true) to eliminate the sequential round-trip.
  2. Consolidate `today`, `month`, `previousMonth`, and `revenueByMonth` into one `$facet` aggregation per collection (`Order`, `Expense`, `MilkCollection`), reducing 12+ aggregations down to 3.
  3. Add short-TTL server-side caching (e.g. 30–60s) or `Cache-Control: private, max-age=30, stale-while-revalidate=60`.
- **Priority:** **Critical**
- **Estimated Improvement:** 50–70% faster `/api/analytics/dashboard-stats` response time and ~60% fewer DB queries.

### Issue 3.2 — `GET /api/customers` Runs Unscoped Full-Database Khata Aggregations on Every Request
- **Exact File Path(s):**
  - `src/app/api/customers/route.ts` (lines 20–27)
  - `src/lib/customer-ledger.ts` (lines 176–212: `allCustomerBalances()`)
  - `src/app/dashboard/pos/page.tsx` (line 115: calls `/customers?limit=300&status=active` just for a dropdown!)
- **Root Cause:** `GET /api/customers` calls `allCustomerBalances()` which scans **every non-archived `CustomerDelivery` and `CustomerPayment` in the entire database** (and runs `lastPaid` as a **sequential 3rd aggregation** after the first two!), even when only 20 customers are displayed OR when POS only needs customer names/IDs. Contrast this with `src/app/api/farmers/route.ts:29`, which correctly scopes `farmerBalances(rows.map(r => r._id))` to the current page!
- **How It Affects Performance:** O(N) full-collection aggregation cost on every page load of Customers and POS; gets progressively slower as delivery/payment history grows.
- **Recommended Solution:**
  1. Add optional `customerIds?: string[]` parameter to `customerBalances()` (matching `farmerBalances`) so `/api/customers` only aggregates the 20 IDs on the current page.
  2. Support `?includeBalances=false` (or lightweight dropdown projection) for POS.
  3. Move `lastPaid` inside the same `Promise.all` or `$facet` in `allCustomerBalances()`.
- **Priority:** **Critical**
- **Estimated Improvement:** 60–85% reduction in DB work on `/dashboard/customers` and `/dashboard/pos`, scaling O(page size) instead of O(all historical deliveries).

### Issue 3.3 — Sequential Database Round-Trips in `POST /api/orders`
- **Exact File Path(s):** `src/app/api/orders/route.ts` (lines 89–162)
- **Root Cause:** `paymentConfig()`, `priceCart()`, `deliveryQuote()`, and `Customer.findOneAndUpdate()` are awaited **one after another** sequentially (4+ Atlas RTTs before even creating the order or calling Razorpay). Additionally, `paymentConfig()` and `deliveryQuote()` both independently query `AppSetting`.
- **How It Affects Performance:** Adds 200–500ms+ of unnecessary wait time to checkout order submission.
- **Recommended Solution:** Run `priceCart()`, `deliveryQuote()`, `paymentConfig()`, and customer lookup in parallel via `Promise.all()`, and batch the `AppSetting` keys into a single `readSettings()` call.
- **Priority:** **Medium**
- **Estimated Improvement:** ~35–50% faster checkout submission latency before payment modal opens.

### Issue 3.4 — `GET /api/analytics/profit-loss` Scans Each Collection 2–4 Times Separately
- **Exact File Path(s):** `src/app/api/analytics/profit-loss/route.ts` (lines 18–42, 84–87)
- **Root Cause:** `statement()` runs 2 separate `Order.aggregate` calls (`total` and `byChannel`) and 2 separate `Expense.aggregate` calls (`total` and `byCategory`), called twice (`current` and `previous`) = **10 aggregations**.
- **How It Affects Performance:** Scans `orders` 4 times and `expenses` 4 times for every Profit & Loss view or date-range change.
- **Recommended Solution:** Use a single `$match` spanning `[prior.start, end]` with `$facet` per collection (3 total aggregations instead of 10).
- **Priority:** **Medium**
- **Estimated Improvement:** ~50–65% fewer DB scans on `/dashboard/profit-loss`.

### Issue 3.5 — Oversized API Payloads (`GET /api/blogs`, `GET /api/customer-ledger`, `GET /api/products`)
- **Exact File Path(s):**
  - `src/app/api/blogs/route.ts` (line 19: returns full `content` HTML body for every post in list view)
  - `src/app/api/customer-ledger/route.ts` (line 28: unbounded `Customer.find(filter)` with NO pagination/limit)
  - `src/app/api/products/route.ts` (line 29: missing `.select(...)` and `.lean()` — returns full hydrated Mongoose documents including all fields)
- **Root Cause:** List endpoints omit field projections (`.select()`), omit `.lean()`, or lack pagination.
- **How It Affects Performance:** Inflates JSON serialization time, bandwidth transfer, and server memory usage (especially `GET /api/blogs` on Homepage and `/blog`, and `GET /api/customer-ledger` as customer count grows).
- **Recommended Solution:** Add `.select('-content')` to `GET /api/blogs`, add `.lean()` and list projection to `GET /api/products`, and add pagination (`page`, `limit`) to `GET /api/customer-ledger`.
- **Priority:** **High**
- **Estimated Improvement:** 40–80% smaller payload size on `/api/blogs` and bounded memory/latency on `/api/customer-ledger`.

### Issue 3.6 — SWR Underutilized & Lacks Request Deduplication Across Dashboard/Shop
- **Exact File Path(s):** `src/app/providers.tsx` (lines 16–21), `src/components/shop/ShopView.tsx`, `src/components/dashboard/DashboardAnalytics.tsx`, `src/components/dashboard/PaginatedModulePage.tsx`
- **Root Cause:** Although `SWRConfig` is mounted in `providers.tsx`, almost all dashboard pages, `DashboardHeader`, `OrderNotificationPoller`, and `ShopView` bypass SWR entirely and use raw `useEffect` + `useState` + `fetchApi()`. That means navigating back and forth between pages (`/dashboard` -> `/dashboard/orders` -> `/dashboard`) discards all data and refetches from scratch with full loading spinners every time.
- **How It Affects Performance:** Zero client-side cache reuse across route transitions; constant loading flashes and redundant API requests.
- **Recommended Solution:** Configure `dedupingInterval` / `keepPreviousData` in `SWRConfig` and migrate read-heavy views (`DashboardAnalytics`, `DashboardHeader` notifications, `ShopView`, `PaginatedModulePage`) to SWR hooks so cached data renders instantaneously while revalidating in the background.
- **Priority:** **High**
- **Estimated Improvement:** Instantaneous perceived navigation on revisited dashboard and storefront views.

---

# 4. MongoDB Performance Audit

### Issue 4.1 — Critical Missing Indexes Causing Collection Scans on MongoDB Atlas
- **Exact File Path(s):**
  - `src/lib/models/MilkCollection.ts` — Queries filter on `{ collectionDate: { $gte, $lt } }` without `farmer` (`dashboard-stats`, `profit-loss`, `milk-collection`, `monthly-summary`, `daily`), yet only `{ farmer: 1, collectionDate: -1 }` exists. **Missing:** `{ collectionDate: -1 }`.
  - `src/lib/models/Order.ts` — `verify-payment` queries `{ razorpayOrderId }`; customer orders filter `{ user, isDeleted }` sorted by `createdAt`; POS filters `{ channel, createdAt }`; analytics filters `{ isDeleted, status, createdAt }`. **Missing:** `{ razorpayOrderId: 1 }` (sparse), `{ user: 1, createdAt: -1 }`, `{ channel: 1, createdAt: -1 }`, `{ isDeleted: 1, status: 1, createdAt: -1 }`.
  - `src/lib/models/Customer.ts` — Checkout & customer khata query `{ $or: [{ user }, { userId }] }`. **Missing:** `{ user: 1 }` and `{ userId: 1 }` (sparse).
  - `src/lib/models/Farmer.ts` & `src/lib/models/Employee.ts` — Self-service endpoints (`/api/farmers/me`, `/api/employees/me`, `/api/milk-collection/me/ledger`) query `{ user: id }`. **Missing:** `{ user: 1 }` (sparse) on both.
  - `src/lib/models/Blog.ts` — `GET /api/blogs` filters `{ isPublished: true }` sorted by `{ publishedAt: -1, createdAt: -1 }`. **Missing:** `{ isPublished: 1, publishedAt: -1, createdAt: -1 }`.
  - `src/lib/models/Notification.ts` — Admin polling queries `{ isRead: { $ne: true } }` sorted by `{ createdAt: -1 }` (without `recipient`). **Missing:** `{ isRead: 1, createdAt: -1 }` and `{ createdAt: -1 }`.
  - `src/lib/models/CustomerDelivery.ts` & `src/lib/models/CustomerPayment.ts` — Ledger aggregations match `{ archivedAt: null, customer }` and `{ status: 'success', archivedAt: null, customer }`. **Missing:** `{ archivedAt: 1, customer: 1, monthKey: 1 }` and `{ archivedAt: 1, status: 1, customer: 1 }`.
  - `src/lib/models/Expense.ts` — Analytics filters `{ isDeleted: { $ne: true }, expenseDate: { $gte, $lte } }`. **Missing:** `{ isDeleted: 1, expenseDate: -1 }`.
- **Root Cause:** Schemas have basic single-field indexes that do not match the leading fields of compound filters/sorts used in actual API queries.
- **How It Affects Performance:** Forces MongoDB `COLLSCAN` (full collection scan) and in-memory `SORT` on Atlas, degrading exponentially as orders, deliveries, milk logs, and notifications grow.
- **Recommended Solution:** Add the targeted compound indexes listed above to the Mongoose schema definitions (and verify with `explain("executionStats")` on Atlas).
- **Priority:** **Critical**
- **Estimated Improvement:** Moves hot queries from O(N) `COLLSCAN` to O(log N) `IXSCAN` (typically 5x–50x faster query execution as data grows).

### Issue 4.2 — Missing `.lean()` on High-Traffic Product Read Endpoints
- **Exact File Path(s):**
  - `src/app/api/products/route.ts` (line 29: `Product.find(query)...` — no `.lean()`)
  - `src/app/api/products/[id]/route.ts` (line 11: `Product.findOne(...)` — no `.lean()`)
- **Root Cause:** Returns full Mongoose Document instances (with getters, setters, change tracking, internal `$__` state) only to immediately serialize them via `NextResponse.json()`.
- **How It Affects Performance:** Adds unnecessary CPU & memory overhead on the most heavily hit storefront endpoints.
- **Recommended Solution:** Append `.lean()` to both read queries.
- **Priority:** **Medium**
- **Estimated Improvement:** ~20–40% less Node.js CPU/memory overhead per `/api/products` read.

### Issue 4.3 — Unnecessary `.populate('recipient', 'name email')` on Every Notification Poll
- **Exact File Path(s):** `src/app/api/notifications/route.ts` (line 24)
- **Root Cause:** Every 20s (`OrderNotificationPoller`) and 30s (`DashboardHeader`) poll triggers an extra `$in` query against the `users` collection to populate `recipient`, even though neither poller displays recipient details.
- **How It Affects Performance:** Doubles MongoDB round-trips on every background poll cycle.
- **Recommended Solution:** Only populate `recipient` when `?includeRecipient=true` (e.g., on `/dashboard/notifications` full page), omitting it for polling requests.
- **Priority:** **Medium**
- **Estimated Improvement:** Cuts MongoDB queries from notification polling in half.

### Issue 4.4 — Unindexed Regex Search (`$regex` with `$options: 'i'`) Across List Endpoints
- **Exact File Path(s):** `src/lib/api-crud.ts` (line 95), `src/app/api/products/route.ts` (line 26), `src/app/api/blogs/route.ts` (line 16)
- **Root Cause:** Leading-wildcard case-insensitive regexes (`{ $regex: search, $options: 'i' }`) cannot use standard B-tree indexes. (`Product` already has a text index `{ name: 'text', description: 'text' }` that is never used!).
- **How It Affects Performance:** Full collection scan on every search keystroke/submission.
- **Recommended Solution:** Use MongoDB `$text` search (or Atlas Search) for product catalog search, and ensure client search inputs are debounced (ShopView uses Enter-to-search, which is good; dashboard tables debounce 400ms).
- **Priority:** **Low**
- **Estimated Improvement:** Faster catalog search at scale (>1,000 products).

---

# 5. Image Performance Audit

### Issue 5.1 — Massive Unoptimized Local Assets in `public/assets/images/` (17.5+ MB)
- **Exact File Path(s):**
  - `public/assets/images/main-slider/shap1.svg` — **5,195.6 KB (5.2 MB!)**
  - `public/assets/images/main-slider/bg4.png` — **2,041.4 KB (2.04 MB)**
  - `public/assets/images/main-slider/bg1.png` — **1,985.4 KB (1.99 MB)**
  - `public/assets/images/about/aboutShape1_1.png` — **1,773.5 KB (1.77 MB)**
  - `public/assets/images/main-slider/product.png` — **770.4 KB**
  - `public/assets/images/about/img.png` — **731.8 KB**
  - `public/assets/images/about/aboutShape1_3.png` — **702.7 KB**
  - `public/assets/images/counterup/3.png` — **677.5 KB**
  - `public/assets/images/about/aboutShape1_4.png` — **443.8 KB**
  - `public/assets/images/social/linkedin.png` — **425.7 KB**
  - `public/assets/images/about/aboutShape1_2.png` — **414.5 KB**
  - Total across `public/assets/`: **41 PNGs = 12.33 MB**, **2,064 SVGs = 8.42 MB**, **6 JPGs = 0.37 MB** (only 4 `.webp` files = 0.04 MB!).
- **Root Cause:** Raw uncompressed template PNGs and an embedded-raster 5.2 MB SVG were copied directly into `public/assets/images/` and referenced directly via `<img src="...">` or CSS `background-image`.
- **How It Affects Performance:** On desktop homepage alone, `AboutSection` downloads **3.33 MB** across 4 decorative PNGs (`aboutShape1_1` through `1_4`), and hero/slider backgrounds download multi-megabyte PNGs, severely hurting **LCP** and mobile bandwidth.
- **Recommended Solution:** Convert all large PNG/JPG decorative and banner assets to compressed WebP/AVIF (typically 80–92% smaller, e.g., 3.33 MB -> <250 KB), compress or replace `shap1.svg`, and remove unused template images/FontAwesome metadata JSON/YML files (over **10.6 MB** of unused FontAwesome `metadata/*.json`, `metadata/*.yml`, `js/all.js`, `sprites/` sit in `public/assets/icone/fontawesome/`).
- **Priority:** **Critical**
- **Estimated Improvement:** 80–90% reduction in image transfer payload (saving 3–6+ MB on desktop homepage loads) and major LCP improvement.

### Issue 5.2 — 45 Raw `<img>` Tags Bypassing `next/image` & Missing `loading="lazy"` / Dimensions
- **Exact File Path(s):**
  - `src/app/(site)/shop/[id]/page.tsx` (line 67 — imports `SafeImage` on line 6, renders raw `<img src={image} />`!)
  - `src/components/home/FoodMenuSection.tsx` (lines 72, 87 — imports `SafeImage` on line 5, renders up to **30 raw `<img>` tags** with NO `loading="lazy"` and NO `width`/`height`!)
  - `src/components/products/ProductCard.tsx` (lines 116, 158, 186 — raw `<img>` for `circleShape.png` & `fire.png` without `loading="lazy"` or dimensions)
  - `src/components/layout/Header.tsx` (4 raw `<img>`), `MobileNav.tsx` (2), `AccountButton.tsx` (2), `TeamSection.tsx` (1), `Sidebar.tsx` (2), plus 15+ dashboard/auth pages.
- **Root Cause:** Template markup used plain `<img>` tags without width/height/lazy attributes, bypassing Next.js automatic resizing, WebP/AVIF transcoding, and responsive `srcset`.
- **How It Affects Performance:** Full-resolution ImageKit product images are downloaded for small 80px thumbnails in `FoodMenuSection`, eager loading competes with Hero LCP bandwidth, and missing intrinsic dimensions trigger **Cumulative Layout Shift (CLS)**.
- **Recommended Solution:** Replace product/content `<img>` tags with `SafeImage` (`next/image`) with accurate `sizes` props (e.g. `sizes="(max-width: 768px) 50vw, 280px"`), add `loading="lazy" decoding="async" width=... height=...` to small decorative icons, and enable `formats: ['image/avif', 'image/webp']` in `next.config.ts`.
- **Priority:** **High**
- **Estimated Improvement:** 50–75% smaller product thumbnail payloads on `/` and `/shop/[id]`, faster LCP, and reduced CLS.

### Issue 5.3 — Duplicate `<SafeImage>` Rendered Inside Every Blog Card
- **Exact File Path(s):** `src/app/(site)/blog/page.tsx` (lines 60–72)
- **Root Cause:** Each blog card mounts two identical `<SafeImage>` elements (the second marked `aria-hidden`) for a template CSS hover animation.
- **How It Affects Performance:** Doubles image DOM nodes and React hydration cost on `/blog` (48 `<Image>` components for 24 posts).
- **Recommended Solution:** Use a single `<SafeImage>` with CSS `transform: scale(...)` hover transition.
- **Priority:** **Low**
- **Estimated Improvement:** Halves image DOM nodes on `/blog`.

---

# 6. Frontend Performance Audit

### Issue 6.1 — 8 Render-Blocking External Stylesheets (437.3 KB Raw / 74.0 KB Gzip) Loaded Globally on EVERY Route
- **Exact File Path(s):**
  - `src/app/layout.tsx` (line 50: `<TemplateStyles />` in root `<head>`)
  - `src/components/layout/TemplateStyles.tsx` (lines 2–26)
- **Root Cause:** `TemplateStyles` injects 8 blocking `<link rel="stylesheet">` tags + 2 Google Fonts stylesheets (`Lobster`, `Poppins`) into the **root layout**, so **every `/dashboard/*` and `/(auth)/*` page** downloads and parses:
  - `bootstrap.min.css` — **227.5 KB** (30.4 KB gzip)
  - `fontawesome/css/all.min.css` — **72.2 KB** (21.0 KB gzip) + triggers ~622 KB of `.ttf`/`.woff2` icon fonts
  - `styles.css` — **54.1 KB** (10.5 KB gzip)
  - `animate.min.css` — **51.6 KB** (3.9 KB gzip)
  - `swiper-bundle.min.css` — **18.0 KB** (4.7 KB gzip) — **DUPLICATED** because `TemplateCarousel.tsx` ALSO imports `swiper/css` into the Webpack/Turbopack CSS bundle!
  - `responsive.css` — **9.3 KB** (2.0 KB gzip)
  - `owl.carousel.min.css` — **3.3 KB** (1.0 KB gzip) — **100% UNUSED** (Swiper is used instead!)
  - `default.css` — **1.3 KB** (0.5 KB gzip)
  - Plus `globals.css` (36.4 KB) and `dashboard.css` (12.0 KB) -> **485.5 KB raw CSS total**.
- **How It Affects Performance:** Directly blocks **First Contentful Paint (FCP)** and **LCP** across the entire application. Dashboard pages (which use Tailwind CSS + `lucide-react`) pay for 8 completely unnecessary storefront stylesheets and FontAwesome webfonts on every load!
- **Recommended Solution:**
  1. Remove unused `owl.carousel.min.css` and duplicate `swiper-bundle.min.css` immediately.
  2. Scope `TemplateStyles` strictly to `(site)` (and only lightweight auth styles to `(auth)`), never loading Bootstrap/Animate/FontAwesome/template CSS in `/dashboard/*`.
  3. Replace external `<link>` Google Fonts with `next/font/google` (`Poppins`, `Lobster`) with `display: "swap"` so fonts are self-hosted, preloaded, and zero-CLS.
  4. Replace `animate.min.css` (51.6 KB) with the 4 small keyframes already defined for scroll reveal, and consider migrating storefront icons from FontAwesome (72 KB CSS + 622 KB fonts) to `lucide-react` SVGs over time.
- **Priority:** **Critical**
- **Estimated Improvement:** Eliminates ~437 KB raw (~74 KB gzip) + 8 render-blocking HTTP requests from `/dashboard/*`, and removes 20–75+ KB of unused/duplicate CSS + external Google Fonts RTT from the storefront critical rendering path.

### Issue 6.2 — Carousel Hydration Layout Shift (CLS) on Homepage
- **Exact File Path(s):** `src/components/ui/TemplateCarousel.tsx` (lines 52–58)
- **Root Cause:** During SSR (`!mounted`), `TemplateCarousel` renders only `slides[0]` inside a plain `<div>`. After client hydration, it swaps to `<Swiper slidesPerView={3 | 4}>`, abruptly resizing card widths and row heights across 6+ homepage carousels.
- **How It Affects Performance:** Measurably hurts **CLS** and causes visual jumping on page load.
- **Recommended Solution:** Render a CSS Grid/Flex skeleton matching the desktop/mobile `slidesPerView` column count and fixed min-height during SSR so the layout dimensions match Swiper's hydrated geometry.
- **Priority:** **Medium**
- **Estimated Improvement:** Eliminates carousel hydration layout jumps (lower CLS).

---

# 7. Dashboard Performance Audit

### Issue 7.1 — `DashboardShell`, `Sidebar`, & `DashboardHeader` Remount on Every Route Navigation
- **Exact File Path(s):**
  - `src/app/dashboard/layout.tsx` (only renders `<DashboardAuthGuard>{children}</DashboardAuthGuard>`)
  - `src/components/dashboard/DashboardShell.tsx` (rendered individually inside all 38 dashboard `page.tsx` files)
  - `src/components/dashboard/DashboardHeader.tsx` (lines 61–97)
- **Root Cause:** Because `DashboardShell` is nested inside each `page.tsx` instead of `dashboard/layout.tsx`, Next.js cannot preserve the shell across route transitions.
- **How It Affects Performance:** Every sidebar click destroys and recreates the Sidebar, Header, matchMedia listener, theme `useEffect`, and **immediately fires 2 fresh HTTP requests** (`/api/notifications/unread-count` and `/api/notifications?all=true&limit=8`) on every navigation!
- **Recommended Solution:** Hoist `DashboardShell` (Sidebar + DashboardHeader + single shared notification poller) into `src/app/dashboard/layout.tsx` and pass page titles via a lightweight context or pathname map.
- **Priority:** **Critical**
- **Estimated Improvement:** Eliminates shell remount flicker and removes 2 redundant API calls on every single dashboard navigation.

### Issue 7.2 — `milk-collection/page.tsx` Re-Fetches Full Daily & Monthly Aggregations on Pagination Clicks
- **Exact File Path(s):** `src/app/dashboard/milk-collection/page.tsx` (lines 70–85)
- **Root Cause:** Changing `page` (e.g., Page 1 -> Page 2) re-runs `load()`, which re-fetches `/milk-collection/reports/daily` and `/milk-collection/reports/monthly-summary` alongside the paginated table rows, even though daily/monthly summary totals do NOT depend on `page`!
- **How It Affects Performance:** Runs two heavy MongoDB aggregations unnecessarily on every page turn.
- **Recommended Solution:** Separate `loadRows` (depends on `page`, `monthFilter`, `yearFilter`, `farmerFilter`) from `loadReports` (depends only on `monthFilter`, `yearFilter`, `farmerFilter` and mutation events).
- **Priority:** **Medium**
- **Estimated Improvement:** Eliminates 2 unnecessary aggregation API calls per pagination click on Milk Collection.

### Issue 7.3 — `PaginatedModulePage` Triggers Double Fetch on Search Change
- **Exact File Path(s):** `src/components/dashboard/PaginatedModulePage.tsx` (lines 67–75)
- **Root Cause:** When `debouncedSearch` updates while `page > 1`, Effect 1 calls `load()` with the old `page`, and Effect 2 calls `setPage(1)`, triggering a second `load()`. Also `extraParams` is compared by object identity in `useCallback` dependencies.
- **How It Affects Performance:** Wastes an extra API request whenever searching from page 2+.
- **Recommended Solution:** Reset `setPage(1)` inside the debounce timer alongside `setDebouncedSearch(search)` (React 18/19 batches both updates into one render & one fetch), and stabilize `extraParams` via `JSON.stringify(extraParams)`.
- **Priority:** **Low**
- **Estimated Improvement:** Removes duplicate search requests on paginated dashboard modules.

### Issue 7.4 — Heavy `recharts` Bundle Eagerly Loaded & Duplicated Across Dashboard Routes
- **Exact File Path(s):**
  - `src/components/dashboard/RevenueChart.tsx`
  - `src/components/dashboard/CategoryPieChart.tsx`
  - `src/components/dashboard/DashboardAnalytics.tsx`
  - `src/app/dashboard/expenses/page.tsx`, `src/app/dashboard/profit-loss/page.tsx`
- **Root Cause:** Static imports of `recharts` without `next/dynamic` caused Turbopack to emit **two separate 393.6 KB (111 KB gzip) `recharts/d3` chunks** (`13iwsd83n4fm5.js` and `0phjmdvyi2yr~.js`).
- **How It Affects Performance:** Heavy JS parse/evaluation time before dashboard KPIs and quick actions become interactive.
- **Recommended Solution:** Dynamically import `RevenueChart` and `CategoryPieChart` via `next/dynamic(..., { ssr: false, loading: () => <ChartSkeleton /> })` so KPI cards and tables render immediately while charts stream in asynchronously.
- **Priority:** **High**
- **Estimated Improvement:** Removes ~111 KB gzipped from initial dashboard route hydration.

---

# 8. Storefront Performance Audit

### Issue 8.1 — `/shop` Double-Fetches `/api/products` on Every Page Load & Ignores `minPrice`/`maxPrice` Server-Side
- **Exact File Path(s):**
  - `src/components/shop/ShopView.tsx` (lines 45–96)
  - `src/app/api/products/route.ts` (lines 11–26)
- **Root Cause:**
  1. `ShopView` has `categories` in `loadProducts`'s dependency array. On mount, it fetches `/api/categories` and `/api/products` simultaneously. When `/api/categories` resolves, `setCategories` recreates `loadProducts`, immediately firing a **second `/api/products` request**! Worse, if the user clicked a category link (`/shop?category=dairy`), the first fetch sends **no category filter** and flashes the wrong products before the second fetch corrects them.
  2. `ShopView` sends `minPrice` and `maxPrice` query params, but `src/app/api/products/route.ts` never reads them.
- **How It Affects Performance:** Doubles product API calls and DB load on every `/shop` visit, flashes wrong results for category URLs, and delays time-to-products behind a client spinner.
- **Recommended Solution:** Fetch initial categories & products on the server in `src/app/(site)/shop/page.tsx` (accepting `searchParams`), allow `/api/products` to accept a category `slug` directly (plus `minPrice`/`maxPrice` filters), and remove `categories` from `loadProducts` dependencies.
- **Priority:** **Critical**
- **Estimated Improvement:** Cuts `/shop` initial API requests by 50%+, eliminates client loading spinner on initial render, and fixes category-slug flash.

### Issue 8.2 — Duplicate Client Fetches on Homepage (`SiteEngagementPopup`) & Checkout (`getPublicSettings`)
- **Exact File Path(s):**
  - `src/components/home/SiteEngagementPopup.tsx` (lines 38–41)
  - `src/app/(site)/checkout/page.tsx` (lines 45–49)
- **Root Cause:**
  1. On every returning visit to `/`, `SiteEngagementPopup` executes `await getSiteStats()` (`GET /api/cms/site-stats`) even though `show` remains `false` (component returns `null`!) and `HomePage` already fetched `siteStats` on the server!
  2. `CheckoutPage` calls `getPublicSettings()` (`GET /api/settings/public`) in a `useEffect`, even though `usePublicSettings()` context already has the server-hydrated settings!
- **How It Affects Performance:** Unnecessary network requests and MongoDB hits on every returning homepage visit and checkout load.
- **Recommended Solution:** In `SiteEngagementPopup`, skip `getSiteStats()` entirely for returning visitors when the popup is not shown (or receive `initialStats` prop from `HomePage`). In `CheckoutPage`, read `onlinePaymentEnabled` directly from `usePublicSettings()`.
- **Priority:** **Medium**
- **Estimated Improvement:** Eliminates 1 unneeded API call per returning `/` visit and 1 per `/checkout` load.

### Issue 8.3 — Full Page Reload (`<a>` Instead of `<Link>`) on Checkout
- **Exact File Path(s):** `src/app/(site)/checkout/page.tsx` (line 197)
- **Root Cause:** Uses `<a href="/shop/">` instead of Next.js `<Link href="/shop">`.
- **How It Affects Performance:** Triggers a full browser reload, re-downloading all HTML, CSS, JS, and re-hydrating Zustand/session from scratch.
- **Recommended Solution:** Replace `<a>` with `next/link` `<Link href="/shop">`.
- **Priority:** **Low**
- **Estimated Improvement:** Instant client-side transition back to `/shop`.

---

# 9. Build and Runtime Audit

### Findings from `npm run build` (`next build` — Next.js 16.2.6 Turbopack)
- **Build Outcome:** Succeeded with **0 build errors** and **0 build warnings**.
- **Build Timings (Windows `F:\` drive):**
  - Turbopack compilation: **52s**
  - TypeScript type checking: **45s**
  - Static page generation (97/97 routes): **3.9s**
  - Total build time: **~101s**
  - *(Note: Next.js dev server also warns of slow filesystem I/O — 230ms benchmark on `F:\gaugram\gaugram\.next/dev`.)*
- **Route Rendering Split (`next build` output):**
  - **20/20 public storefront routes (`(site)/*`)** are `ƒ Dynamic` (0 static/ISR storefront pages!).
  - **12/38 dashboard routes** are `ƒ Dynamic` (parameterized `[id]` routes), **26/38** are `○ Static` client shells.
- **`next.config.ts` Audit:**
  - Currently only configures `images.remotePatterns` (`ik.imagekit.io/shivsuman/**`).
  - **Missing optimizations:**
    - `images.formats: ['image/avif', 'image/webp']` (enables AVIF/WebP modern format negotiation for `next/image`).
    - `images.minimumCacheTTL` (default is short; increasing to `86400`+ avoids frequent re-optimization of ImageKit/product photos).
    - No `experimental.optimizePackageImports` for `recharts`, `swiper`, `date-fns`/etc. if needed.
- **Memory-Intensive Runtime Operations:**
  - `GET /api/customer-ledger` loads **all customers** + **all customer balances** into Node.js memory to sort in JS (`src/app/api/customer-ledger/route.ts:27–54`).
  - `GET /api/customers` loads **all customer balances** via `allCustomerBalances()` on every paginated request.
  - `GET /api/analytics/dashboard-stats` runs 28 concurrent/sequential aggregations + `$lookup` unwind over 6 months of order line items.

---

# 10. Performance Measurements

### 10.1 Measured Production Bundle Sizes (`.next/static/chunks/`)
| Metric | Measured Value |
| :--- | :--- |
| **Total Production JS Chunks** | **78 chunks** |
| **Total JS Size (Uncompressed)** | **3,202.2 KB (3.13 MB)** |
| **Built CSS Chunks (Tailwind + Swiper + Dashboard)** | **75.5 KB raw** (`54.3 KB` + `13.2 KB` + `8.0 KB`) |
| **External Render-Blocking Template CSS (`TemplateStyles.tsx`)** | **437.3 KB raw / 74.0 KB gzipped** across 8 `<link>` requests |
| **Combined CSS Footprint** | **512.8 KB uncompressed** |

#### Top 8 Largest Production JS Chunks (Measured Raw & Gzipped)
| Chunk File | Raw Size | Gzipped Size | Primary Library Contents |
| :--- | ---: | ---: | :--- |
| `13iwsd83n4fm5.js` | **393.6 KB** | **110.8 KB** | `recharts` / `d3` (duplicated) |
| `0phjmdvyi2yr~.js` | **393.6 KB** | **111.0 KB** | `recharts` / `d3` (duplicated) |
| `0m_p1bxtorv5i.js` | **221.0 KB** | **69.0 KB** | `react-dom` / framework |
| `0z_buprzho_jn.js` | **134.8 KB** | **36.7 KB** | Next.js / shared runtime |
| `03~yq9q893hmn.js` | **110.0 KB** | **38.5 KB** | Shared vendor / app runtime |
| `0c5-kmglp.~.t.js` | **102.1 KB** | **30.0 KB** | `swiper` |
| `0n4z.7yu76je-.js` | **53.4 KB** | **12.6 KB** | Shared module chunk |
| `12-wtdrzrg9vx.js` | **50.3 KB** | **12.9 KB** | `@tanstack/react-table` |

#### Static Asset Payload Audit (`public/assets/`)
| File Type | File Count | Total Size | Notes |
| :--- | ---: | ---: | :--- |
| `.png` | 41 | **12.33 MB** | Includes 2.04 MB, 1.99 MB, 1.77 MB, 770 KB, 732 KB, 703 KB unoptimized PNGs |
| `.json` | 3 | **9.06 MB** | Unused FontAwesome metadata JSONs in `public/assets/icone/fontawesome/metadata/` |
| `.svg` | 2,064 | **8.42 MB** | Includes **5.2 MB** `main-slider/shap1.svg` + unused FontAwesome SVG sprites |
| `.js` | 22 | **6.57 MB** | Includes unused FontAwesome JS (`all.js`, `all.min.js`, etc.) |
| `.css` | 28 | **1.78 MB** | Includes unused `sty.css` (1.01 MB) + 8 loaded template CSS files (437.3 KB) |
| `.ttf` / `.woff2` | 8 | **0.97 MB** | FontAwesome icon webfonts |

### 10.2 Core Web Vitals & Lighthouse Telemetry
| Metric | Status | Notes |
| :--- | :--- | :--- |
| **Lighthouse Performance Score** | **Not Measurable** | Chrome DevTools MCP & Lighthouse CLI are unavailable in this environment (no packages installed per audit rules). |
| **FCP / LCP / INP / CLS / TTFB** | **Not Directly Measured (Browser Unavailable)** | Root-cause bottlenecks directly impacting each metric are verified above: **TTFB** (17 HTTP self-loopbacks + 28-query dashboard + Atlas RTT), **FCP** (8 render-blocking CSS files + ScrollReveal hiding hero), **LCP** (2–5 MB unoptimized hero/about images + raw `<img>`), **CLS** (TemplateCarousel 1-slide SSR fallback + `<img>` missing dimensions), **INP** (393 KB eager Recharts + monolithic 770-line POS component + per-card `useMounted()` re-renders). |

> **How to capture live baseline numbers locally in Chrome:** Run `npm run build && npm run start`, open Chrome Incognito -> DevTools -> **Lighthouse** tab (Mobile + Desktop) on `/`, `/shop`, and `/dashboard` to record exact baseline FCP, LCP, INP, CLS, and TTFB before and after fixes.

---

# Top 10 Performance Issues to Fix First (Prioritized Action Plan)

| Rank | Priority | Issue | Primary File(s) | Expected Impact |
| :---: | :---: | :--- | :--- | :--- |
| **1** | **Critical** | **Eliminate 17 Server-Side Self-HTTP Loopbacks & 4x Duplicate `/api/cms/homepage` Fetches on `/`** by reading MongoDB directly via `React.cache()` + `unstable_cache` with `revalidateTag()`. | `src/app/(site)/page.tsx`, `src/app/(site)/layout.tsx`, `src/lib/services/*`, `AboutSection.tsx`, `OfferSection.tsx`, `DownloadSection.tsx` | **60–85% faster Homepage TTFB**; removes 17 loopback HTTP hops per load. |
| **2** | **Critical** | **Replace Global `force-dynamic` on `(site)/layout.tsx` with ISR + On-Demand Tag Revalidation** so public/CMS/legal pages don't hit MongoDB Atlas on every request. | `src/app/(site)/layout.tsx`, `src/app/(site)/*/page.tsx`, admin settings/CMS write routes | **<50ms cached server responses** across ~15–20 storefront pages. |
| **3** | **Critical** | **Add Missing Compound MongoDB Indexes** on `MilkCollection`, `Order`, `Customer`, `Farmer`, `Employee`, `Blog`, `Notification`, `CustomerDelivery`, `CustomerPayment`, `Expense`. | `src/lib/models/*.ts` | **5x–50x faster DB queries** on MongoDB Atlas (replaces `COLLSCAN` with `IXSCAN`). |
| **4** | **Critical** | **Scope `TemplateStyles` Out of `/dashboard/*` & Remove Unused/Duplicate CSS + Migrate to `next/font`** (remove `owl.carousel.min.css`, duplicate `swiper-bundle.min.css`, and stop loading 437 KB of storefront CSS on dashboard routes). | `src/app/layout.tsx`, `src/components/layout/TemplateStyles.tsx`, `src/app/(site)/layout.tsx` | **Removes 437 KB raw (74 KB gzip) + 8 render-blocking CSS requests** from all dashboard routes; faster FCP on storefront. |
| **5** | **Critical** | **Hoist `DashboardShell` into `src/app/dashboard/layout.tsx` & Consolidate Notification Polling** (stop remounting Sidebar/Header on every click and merge 20s + 30s pollers with tab-visibility pause). | `src/app/dashboard/layout.tsx`, `DashboardShell.tsx`, `DashboardHeader.tsx`, `OrderNotificationPoller.tsx` | **Instant dashboard route transitions**; cuts background notification traffic by **66–80%**. |
| **6** | **Critical** | **Optimize `GET /api/analytics/dashboard-stats`** (merge 2 sequential waves into 1, consolidate 12+ overlapping aggregations into `$facet`, add short cache TTL). | `src/app/api/analytics/dashboard-stats/route.ts` | **50–70% faster `/dashboard` load**; ~60% fewer MongoDB queries. |
| **7** | **Critical** | **Scope `GET /api/customers` Balances to Current Page Only** (stop calling full-database `allCustomerBalances()` on every paginated Customers & POS load; parallelize `lastPaid`). | `src/app/api/customers/route.ts`, `src/lib/customer-ledger.ts`, `src/app/dashboard/pos/page.tsx` | **60–85% faster Customers & POS loads**; prevents O(N) scaling collapse. |
| **8** | **Critical** | **Compress Multi-Megabyte Images in `public/assets/images/` & Replace Raw `<img>` with `SafeImage` (`next/image`) + Enable AVIF/WebP** (fix 5.2 MB `shap1.svg`, 3.33 MB About PNGs, 2 MB slider PNGs, and 30 eager `<img>` tags in `FoodMenuSection`). | `public/assets/images/*`, `next.config.ts`, `FoodMenuSection.tsx`, `shop/[id]/page.tsx`, `ProductCard.tsx` | **80–90% smaller static image payloads (3–6+ MB saved)**; dramatic LCP & CLS improvement. |
| **9** | **Critical** | **Fix `/shop` Double-Fetch & SSR Initial Catalog** (stop fetching `/api/products` twice on mount when `categories` loads; pass SSR initial data from `shop/page.tsx`; add server-side `minPrice`/`maxPrice` filtering + `.lean()`). | `src/app/(site)/shop/page.tsx`, `src/components/shop/ShopView.tsx`, `src/app/api/products/route.ts` | **50%+ fewer `/shop` requests**, eliminates initial loading spinner & category-slug flash. |
| **10** | **High** | **Add `next/dynamic` Code-Splitting for Heavy Charts & Modals + Deduplicate `shop/[id]` `getProduct()`** (lazy-load 393.6 KB `recharts` chunks, `SearchModal`, `CartDrawer`, and wrap `getProduct` in `React.cache()`). | `DashboardAnalytics.tsx`, `expenses/page.tsx`, `profit-loss/page.tsx`, `shop/[id]/page.tsx`, `Header.tsx` | **~110–220 KB gzipped less initial JS** on dashboard & **~40–50% faster `/shop/[id]` TTFB**. |

---

*Audit complete. Awaiting your approval before implementing any optimizations.*
