# PROJECT_CONTEXT.md — GauGram Dairy & Bakery

> **Purpose:** Complete, source-verified technical reference for developers and AI assistants working on **GauGram Dairy & Bakery**.  
> **Scope:** Every file path, model, route, integration, convention, and limitation documented below has been verified directly against the repository at the project root. No secret values are included.

---

# 1. Project Overview

- **Project Name:** GauGram Dairy & Bakery (`package.json` package name: `"frontend"`)
- **Main Purpose:** A unified full-stack e-commerce storefront and dairy/bakery enterprise operations platform (ERP).
- **Problem It Solves:** Combines online local dairy/bakery ordering (with radius-based delivery validation, Razorpay/COD checkout, and OTP proof-of-delivery) with day-to-day physical dairy operations: over-the-counter POS billing, monthly customer credit accounts (**Khata**), daily farmer milk collection with FAT/SNF tiered pricing, farmer payout ledgers, expense tracking, profit/loss analytics, CMS management, and automated Email/WhatsApp monthly notifications.
- **Current Development Status:** Actively implemented full-stack Next.js 16 monolith (consolidated from an earlier separate frontend + Express backend architecture, as evidenced by port comments in `src/lib/constants.ts`, `src/lib/api.ts`, and `scripts/seed-auth.mjs`).
  - **TypeScript compilation (`npx tsc --noEmit`):** Passing with 0 errors.
  - **ESLint (`npm run lint`):** Currently reports 332 source issues (281 errors, 51 warnings — predominantly `@typescript-eslint/no-explicit-any` and `@next/next/no-img-element`).
  - **Automated Testing:** Not implemented (no test runner or `*.test.*` / `*.spec.*` files exist).
- **Main Features:**
  - **Implemented:**
    - Customer e-commerce storefront (catalog, category/type filtering, search, cart, wishlist, checkout, order tracking, verified-purchase product reviews, blog with comments, store locator, CMS-managed legal/FAQ/homepage sections).
    - Authentication & RBAC via Better Auth (email or phone login, signup with automatic customer profile creation, password reset/change, web cookie sessions + mobile Bearer tokens).
    - Radius-based delivery quoting & enforcement (Haversine distance against main store + active branches).
    - Online payments via Razorpay (server-side order creation + HMAC-SHA256 signature verification) & Cash on Delivery (COD).
    - 6-digit Proof-of-Delivery OTP workflow (hashed storage, resend cooldown, max attempts, rider verification).
    - POS (product-based counter sales with stock deduction & optional Khata charging) and Quick Counter Sales (lump-sum daily takings).
    - Customer Khata (monthly credit deliveries, multi-month FIFO/targeted payment allocation, customer self-pay via Razorpay, month archiving).
    - Farmer Milk Collection (FAT/SNF tiered pricing + SNF bonus or fixed per-liter pricing, morning/evening sessions, daily/monthly reports, farmer payout ledger).
    - Expense tracking & Profit/Loss / Revenue / Dashboard analytics (Recharts visualizations).
    - In-app notifications + Monthly Email (Nodemailer) & WhatsApp (Twilio) notification batching, templates, and logs.
    - Role-scoped admin/staff/delivery/farmer dashboard & ImageKit server-proxied media uploads.
  - **Partially Implemented / Legacy:**
    - Multi-tenancy (`tenantId` fields exist on many Mongoose models and a Franchises module exists for `super_admin`, but full cross-route tenant isolation is not uniformly enforced).
    - Coupons (`couponCode` / `couponDiscount` state exists in `src/stores/cart-store.ts`, but online checkout deliberately ignores client-supplied discounts because no backend coupon system exists).
    - User Management screen (`src/app/dashboard/users/page.tsx` is a static informational placeholder; users are managed via Employees/Farmers/Customers/Franchises/People).
    - Legacy models (`Invoice`, `Company`, `Setting`, `OrderItem`) remain defined in `src/lib/models/` from the pre-consolidation backend, with minimal or no active write routes.

---

# 2. Technology Stack

| Layer | Technology | Version (`package.json`) | Status / Notes |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | Next.js (App Router, Turbopack) | `16.2.6` | Core framework (`src/app/`) |
| **UI Runtime** | React & React DOM | `19.2.4` | Core UI runtime |
| **Backend Framework** | Next.js Route Handlers + `src/proxy.ts` | `16.2.6` | REST APIs under `src/app/api/` |
| **Programming Languages** | TypeScript (`strict: true`), JavaScript ESM (`.mjs`) | TypeScript `^5` | `.ts`/`.tsx` for app, `.mjs` for configs & scripts |
| **CSS & Styling** | Tailwind CSS v4 (`@tailwindcss/postcss`), Bootstrap 5 + Template CSS, Custom Dashboard CSS | `tailwindcss@^4` | Dual styling architecture (see Section 7) |
| **UI & Data Viz Libraries** | `lucide-react`, `sonner`, `@tanstack/react-table`, `recharts`, `swiper`, `clsx`, `tailwind-merge`, `class-variance-authority` | See `package.json` | Actively used across storefront & dashboard |
| **Database & ODM** | MongoDB Node Driver + Mongoose ODM | `mongodb@^7.5.0`, `mongoose@^9.7.4` | Single MongoDB DB shared by Mongoose & Better Auth |
| **Authentication** | Better Auth + Mongo Adapter + `bcryptjs` | `better-auth@^1.6.25`, `bcryptjs@^3.0.3` | Cookie + Bearer token sessions, bcrypt password hashes |
| **Client State & Fetching** | Zustand (`persist`), SWR, native `fetch` (`src/lib/api.ts`) | `zustand@^5.0.13`, `swr@^2.4.2` | Cart/wishlist persisted in `localStorage` |
| **Third-Party Integrations** | Razorpay REST API, ImageKit.io Upload API & CDN, Nodemailer (SMTP), Twilio WhatsApp REST API | `nodemailer@^9.0.5` (others use native `fetch` + Node `crypto`) | No Razorpay/Twilio/ImageKit SDKs required |
| **Linting** | ESLint v9 Flat Config + `eslint-config-next` | `eslint@^9`, `eslint-config-next@16.2.6` | Configured in `eslint.config.mjs` |
| **Installed but Unused / Minimal** | `@radix-ui/*` (10 pkgs), `react-hook-form`, `@hookform/resolvers`, `zod`, `framer-motion`, `axios` | See `package.json` | 0 imports in `src/` except `axios` (type-only import in `src/lib/utils.ts`) |

---

# 3. Complete Project Structure

```text
gaugram/
├── .env                                # Local environment variables (NEVER commit/expose secrets)
├── .vscode/                            # VS Code workspace config (extensions, settings, launch)
├── AGENTS.md                           # Next.js 16 breaking-change warning & docs pointer
├── CLAUDE.md                           # References @AGENTS.md
├── PROJECT_CONTEXT.md                  # This technical documentation file
├── README.md                           # Project overview & setup guide
├── eslint.config.mjs                   # ESLint 9 flat config (ignores .next, out, build, public)
├── next.config.ts                      # Next.js config (ImageKit remotePatterns)
├── package.json                        # Scripts & dependencies
├── postcss.config.mjs                  # Tailwind v4 PostCSS plugin config
├── tsconfig.json                       # TypeScript strict config (`@/*` -> `./src/*`)
├── public/                             # Static public assets (excluded from ESLint)
│   └── assets/                         # css/, icone/ (FontAwesome), images/, js/, vendor/ (Bootstrap, Owl, Swiper)
├── scripts/                            # Standalone Node.js ESM maintenance & seeding scripts
│   ├── seed-auth.mjs                   # Seeds super_admin, repairs sparse phone index, backfills better-auth accounts
│   ├── backfill-roles.mjs              # Repairs missing user/customer/phone-email links (--apply)
│   ├── fix-code-indexes.mjs            # Rebuilds partial unique indexes on farmerCode & employeeCode (--apply)
│   └── repair-milk-amounts.mjs         # Recomputes historical milk collection amounts & farmer balances (--apply)
└── src/
    ├── proxy.ts                        # Next.js 16 network proxy: CORS for /api/*, pass-through for /dashboard/*
    ├── app/                            # Next.js App Router
    │   ├── layout.tsx                  # RootLayout: metadata/OG, TemplateStyles, theme pre-paint script, Providers, Sonner
    │   ├── providers.tsx               # Client Providers: Zustand persist rehydration + SWRConfig
    │   ├── globals.css                 # Tailwind v4 import, @theme tokens, mobile footer/drawer/z-index & global CSS
    │   ├── loading.tsx / not-found.tsx # Global loading & 404 boundaries
    │   ├── robots.ts / sitemap.ts      # Dynamic robots.txt and XML sitemap generators
    │   ├── (auth)/                     # Authentication pages (login, signup, forgot-password, reset-password/[token])
    │   ├── (site)/                     # Public customer storefront (force-dynamic layout + 24 pages)
    │   ├── dashboard/                  # Protected multi-role backoffice portal (38 pages across 24 modules)
    │   ├── api/                        # 89+ REST API route handlers across 27 resource domains
    │   └── shared/                     # Legacy empty Angular-style stub files (unused; see Section 12)
    ├── components/                     # Feature-grouped React components
    │   ├── account/                    # Customer account profile panel
    │   ├── auth/                       # RedirectIfSignedIn guard for auth pages
    │   ├── blog/                       # BlogComments, BlogSidebar
    │   ├── cart/                       # Slide-out CartDrawer
    │   ├── cms/                        # CmsPageContent renderer
    │   ├── dashboard/                  # 24 reusable dashboard components (Shell, Sidebar, Tables, Forms, Charts, OTP)
    │   ├── home/                       # 14 homepage section components
    │   ├── layout/                     # Header, Footer, MobileNav, MobileFooter, SearchModal, SiteLayout, TemplateStyles
    │   ├── legal/                      # Shared LegalPage component
    │   ├── products/                   # ProductCard, ProductDetailActions
    │   ├── reviews/                    # ProductReviews, OrderReviewPanel, StarRating
    │   ├── seo/                        # LocalBusinessJsonLd structured data
    │   ├── shop/                       # ShopView (filter drawer, sorting, pagination)
    │   └── ui/                         # BrandMark, ClientOnly, FaqAccordion, PasswordInput, PersonAvatar, SafeImage, TemplateCarousel
    ├── contexts/
    │   └── public-settings-context.tsx # PublicSettingsProvider & helper accessors (settingStr, settingBool, socialLinks)
    ├── hooks/
    │   ├── useCategories.ts            # SWR hooks: useCategories, useCategory
    │   ├── useMounted.ts               # Client mount guard to avoid hydration mismatches
    │   ├── useOrders.ts                # SWR hooks: useOrders, useOrder
    │   └── useProducts.ts              # SWR hooks: useProducts, useProduct
    ├── lib/                            # Core server/shared business logic & integrations
    │   ├── models/                     # 27 Mongoose schemas + barrel export (`index.ts`)
    │   ├── dashboard/                  # Dashboard API helpers, entity types, role-nav RBAC, milk columns, receipt builder
    │   ├── services/                   # Server-side service helpers (cms.ts, products.ts, public-settings.ts, settings.ts)
    │   ├── api-crud.ts                 # Standard API responses (ok/fail/duplicateFail), requireUser, CRUD route factories
    │   ├── api.ts                      # Fetch-based API client + Axios compatibility shim (15s timeout)
    │   ├── app-settings.ts             # DB-first AppSetting reader + paymentConfig()
    │   ├── auth.ts                     # Better Auth server configuration, trustedOrigins, hooks, plugins
    │   ├── auth-client.ts              # Better Auth React client (same-origin baseURL)
    │   ├── auth-redirect.ts            # Role-based home & safe post-auth redirect resolver
    │   ├── cms-section.ts              # CMS section lookup helper
    │   ├── constants.ts                # ROLES, ADMIN_ROLES, MANAGER_ROLES, enums, CMS_SECTIONS, COLLECTIONS
    │   ├── create-login.ts             # Creates/updates/deletes synced `users` + `account` credentials & phone emails
    │   ├── customer-ledger.ts          # Customer Khata ledger computation & balances
    │   ├── date-range.ts               # Date range query helpers
    │   ├── db.ts                       # Cached Mongoose connector (`connectDB`) & `DB_NAME` parser
    │   ├── delivery-otp.ts             # 6-digit OTP generation, bcrypt hashing, expiry/attempt rules, dispatch
    │   ├── delivery-quote.ts           # Haversine distance check & server-authoritative delivery fee quoting
    │   ├── fetcher.ts                  # SWR fetcher unwrapping `{ status, message, data }`
    │   ├── generate-code.ts            # Code generators (farmer/employee codes)
    │   ├── milk-ledger.ts              # Farmer milk collection & payout ledger calculations
    │   ├── milk-pricing.ts             # Single source of truth for FAT/SNF & fixed milk pricing
    │   ├── month-key.ts                # `YYYY-MM` month key utilities
    │   ├── monthly-notify.ts           # Batch monthly reminder builder & logger
    │   ├── notify-channels.ts          # Nodemailer SMTP & Twilio WhatsApp dispatch + template renderer
    │   ├── order-pricing.ts            # Server-authoritative cart pricing (`priceCart`), stock decrement, order numbers
    │   ├── payment-plan.ts             # Pure multi-month payment allocation (`planAllocation`)
    │   ├── product-utils.ts            # Product display/normalization utilities
    │   ├── razorpay.ts                 # Razorpay order creation & HMAC-SHA256 verification
    │   ├── reviews.ts                  # Review eligibility & rating aggregation helpers
    │   ├── store-doc.ts / store-info.ts# Store document & settings normalization
    │   ├── swiper-utils.ts             # Swiper configuration helpers
    │   └── utils.ts                    # `cn`, `getApiErrorMessage`, `toBool`, `formatPrice`, `toDateInput`, `formatDate`
    ├── stores/                         # Zustand stores (`cart-store.ts`, `wishlist-store.ts`) + `auth-store.ts` hook wrapper
    ├── styles/
    │   └── dashboard.css               # Dashboard-specific theme, cards, tables, and form styles
    └── types/
        └── index.ts                    # Shared TypeScript interfaces (`UserRole`, `Product`, `Order`, `CartItem`, etc.)
```

### Main Entry Points
- **Network Proxy:** `src/proxy.ts` (Next.js 16 replacement for `middleware.ts`)
- **Root App Shell:** `src/app/layout.tsx` -> `src/app/providers.tsx`
- **Public Storefront:** `src/app/(site)/layout.tsx` -> `src/app/(site)/page.tsx`
- **Dashboard Portal:** `src/app/dashboard/layout.tsx` (`DashboardAuthGuard`) -> `src/app/dashboard/page.tsx`
- **Auth API Catch-All:** `src/app/api/auth/[...all]/route.ts` -> `src/lib/auth.ts`
- **Database Entry:** `src/lib/db.ts` (`connectDB`) and `src/lib/models/index.ts`

---

# 4. Application Architecture

### High-Level Architecture
GauGram runs as a single **Next.js 16 App Router** application serving both Server/Client React pages and RESTful JSON API route handlers backed by MongoDB.

```text
Browser / Mobile App
   │
   ├──► / (site) pages ──► RSC resolves public settings (`getPublicSettings`) ──► Client Hydration
   │                          └─ Zustand (Cart/Wishlist) + SWR / fetchApi() ──► /api/*
   │
   ├──► /dashboard/* ──► DashboardAuthGuard (useSession + canAccessRoute) ──► /api/*
   │
   └──► /api/* ──► src/proxy.ts (CORS headers & OPTIONS preflight)
                      │
                      ├──► /api/auth/[...all] ──► Better Auth (`src/lib/auth.ts`) ──► MongoClient (users/account/session)
                      │
                      └──► Domain Route Handlers ──► requireUser(req, roles) ──► connectDB()
                                                        │
                                                        ├──► Mongoose Models (`src/lib/models/*`) ──► MongoDB
                                                        └──► External APIs (Razorpay / ImageKit / SMTP / Twilio)
```

### Frontend-to-Backend Communication
1. **`src/lib/api.ts`**: Primary HTTP client wrapping native `fetch` with a 15-second `AbortSignal.timeout`.
   - In the browser, sends relative `/api/...` requests (automatically carrying session cookies).
   - On the server (RSC/SSR), resolves an absolute base URL using `NEXT_PUBLIC_APP_URL` -> `VERCEL_URL` -> `http://localhost:${PORT || 3000}`.
   - Exports typed helpers (`fetchApi`, `fetchPaginatedApi`, `postApi`, `putApi`, `patchApi`, `deleteApi`) and an `api` Axios-compatible shim (`api.get/post/put/patch/delete`, handling `FormData` without mangling multipart boundaries).
2. **`src/lib/fetcher.ts`**: Minimal SWR fetcher that parses JSON and unwraps `data.data`.
3. **`src/lib/auth-client.ts`**: Better Auth React client (`signIn`, `signUp`, `signOut`, `useSession`) pinned to `window.location.origin` in the browser to avoid cross-origin preflight redirects across deployment aliases.

### Standard API Request & Response Flow
- **Success payload:**
  ```json
  {
    "status": true,
    "message": "Fetched",
    "data": { "...": "..." },
    "pagination": { "total": 100, "page": 1, "limit": 20, "totalPages": 5, "hasNext": true, "hasPrev": false }
  }
  ```
- **Error payload:**
  ```json
  { "status": false, "message": "Human-readable error message" }
  ```
- **Reusable CRUD Pipeline (`src/lib/api-crud.ts`):**
  - `requireUser(request, roles)` validates the session via `auth.api.getSession({ headers: request.headers })` and returns `401` (not signed in) or `403` (role not in `roles`). Passing `[]` allows any authenticated user.
  - `buildListQuery()` parses `?page`, `?limit`, `?sortBy`, `?sortOrder`, `?search` (regex across `searchFields`), explicit `filterFields`, and inclusive `?from`/`?to` date bounds.
  - `duplicateFail()` maps MongoDB duplicate key (`code === 11000`) errors to `409 Conflict` with friendly labels (`farmerCode`, `employeeCode`, `phone`, `email`).

### Proxy / Middleware Flow (`src/proxy.ts`)
- Matches `["/dashboard/:path*", "/api/:path*"]`.
- **`/dashboard/*`**: Intentionally passes through without server-side redirects; auth is enforced client-side by `DashboardAuthGuard` after session hydration (preventing false reload redirects) and server-side on every API route.
- **`/api/*`**: Applies CORS headers for origins listed in `API_ALLOWED_ORIGINS` (supporting mobile WebViews/Capacitor with `Access-Control-Allow-Credentials: true`) and immediately handles `OPTIONS` preflight with `204`.

---

# 5. Database Documentation

### Connection & Collection Architecture
- **Database Engine:** MongoDB.
- **Connection Pooling (`src/lib/db.ts`):** Caches Mongoose connection in `global._mongooseCache`. Requires `MONGODB_URI` to explicitly include the database name path (e.g., `.../<dbName>?...`); exports `DB_NAME` and throws on startup if missing (preventing silent fallback to `test`).
- **Dual Driver Sync:** Mongoose (`src/lib/db.ts`) handles application models, while Better Auth (`src/lib/auth.ts`) uses a raw `MongoClient` pointed at the exact same `DB_NAME`.
- **Better Auth Collections:**
  - `users` (shared with Mongoose `User` model via `user.modelName: "users"` in `src/lib/auth.ts`)
  - `account` (stores credential provider records & bcrypt password hashes; kept in sync by `src/lib/create-login.ts` and `scripts/seed-auth.mjs`)
  - `session` & `verification` (managed internally by Better Auth)

### Mongoose Models (`src/lib/models/`, exported via `src/lib/models/index.ts`)

| Model | Collection | Purpose | Key Fields & Indexes | References / Dependencies |
| :--- | :--- | :--- | :--- | :--- |
| **`User`** | `users` | Core auth & identity table shared with Better Auth | `name`, `email` (unique, sparse), `phone` (unique, sparse), `password` (`select: false`), `role` (enum `ROLES`, indexed), `avatar`, `address {street,city,state,pincode,lat,lng}`, `isActive`, `resetPasswordToken`, `resetPasswordExpire`, `isDeleted`, `tenantId`. Index: `{role, isActive}` | Referenced by almost all models (`createdBy`, `user`, `userId`, `tenantId`) |
| **`Customer`** | `customers` | Storefront buyer & Khata account profile | `name`, `email`, `phone` (indexed), `address`, `city`, `gst`, `lat`, `lng`, `totalOrders`, `totalSpent`, `avatar {url,fileId}`, `status` (`active`/`inactive`) | `user` & `userId` -> `User`, `createdBy`/`tenantId` -> `User` |
| **`Farmer`** | `farmers` | Dairy milk supplier profile & running ledger summary | `farmerCode` (partial unique index where string), `name`, `phone` (indexed), `email`, `address`, `village`, `bankAccount`, `ifsc`, `defaultFatRate` (default 45), `totalMilkCollected`, `totalPaid`, `balance`, `avatar`, `status`, `isDeleted` | `user` -> `User`, `createdBy`/`tenantId` -> `User` |
| **`Employee`** | `employees` | Staff member record & public team roster flag | `employeeCode` (partial unique index where string), `department` (`dairy`/`bakery`/`delivery`/`admin`/`sales`), `designation`, `salary`, `joinDate`, `avatar`, `isTeamMember` (indexed), `teamSortOrder`, `status` | `user` -> `User` (required), `createdBy`/`tenantId` -> `User` |
| **`Category`** | `categories` | Product category hierarchy | `name`, `slug` (unique), `description`, `image`, `productType` (`dairy`/`bakery`/`both`), `sortOrder`, `isActive` | `parent` -> `Category`, `createdBy`/`tenantId` -> `User` |
| **`Product`** | `products` | Sellable dairy/bakery catalog item | `sku` (unique, sparse), `name`, `slug`, `categoryName`, `productType`, `hsnCode`, `unit` (`PCS`/`KG`/`LTR`/`BOX`/`MTR`), `costPrice`, `sellingPrice`, `mrp`, `gstPercent` (`0/5/12/18/28`), `discountPercent`, `stockQty` (indexed), `lowStockAlert`, `images [{url,fileId}]`, `barcode` (unique, sparse), `isFeatured`, `status`, `isDeleted`. Text index on `{name, description}`; compound `{status, productType, isFeatured}` | `category` -> `Category`, `userId`/`createdBy`/`tenantId` -> `User` |
| **`Order`** | `orders` | Online, POS, and Counter sales | `orderNumber` (unique), `channel` (`online`/`pos`/`counter`), `items[]` (embedded line snapshots), `subtotal`, `gstAmount`, `deliveryCharge`, `discount`, `total`, `paymentMethod` (`COD`/`Razorpay`/`Online`/`Cash`/`UPI`), `paymentStatus` (`pending`/`paid`/`failed`/`refunded`), `razorpayOrderId`, `razorpayPaymentId`, `status` (`Pending`/`Confirmed`/`Packed`/`Delivered`/`Cancelled`), `deliveryAddress`, `deliveryDistanceKm`, `deliveryOtp {code [select:false], codeHash, issuedAt, expiresAt, attempts, verifiedAt, verifiedBy, lastSentAt, sendCount, channels}`, `trackingHistory[]`, `isDeleted`. Indexes: `{createdAt:-1}`, `{status, paymentStatus}` | `customer` -> `Customer`, `user` -> `User`, `items[].product` -> `Product`, `deliveryOtp.verifiedBy` -> `User`, `invoice` -> `Invoice`, `createdBy`/`tenantId` -> `User` |
| **`OrderItem`** | `orderitems` | Standalone order line item schema (legacy; orders embed `items[]`) | `name`, `sku`, `qty`, `unit`, `rate`, `gstPercent`, `amount` | `product` -> `Product` |
| **`Review`** | `reviews` | Verified-purchase product rating | `name`, `rating` (1–5), `comment` (max 2000), `isApproved` (default true). Unique index: `{product, order, user}`; compound `{product, isApproved, createdAt:-1}` | `product` -> `Product`, `order` -> `Order`, `user` -> `User`, `customer` -> `Customer` |
| **`CustomerDelivery`** | `customerdeliveries` | Daily Khata credit delivery entry (separate from immediate-pay `Order`) | `deliveryDate`, `items [{product,name,qty,unit,rate,amount}]`, `totalAmount`, `monthKey` (`YYYY-MM`), `archivedAt`, `notes`. Indexes: `{customer, monthKey}`, `{customer, deliveryDate:-1}` | `customer` -> `Customer`, `order` -> `Order` (optional link from POS khata sale), `items[].product` -> `Product`, `createdBy` -> `User` |
| **`CustomerPayment`** | `customerpayments` | Cash/UPI/Bank/Razorpay payment received against customer Khata | `amount`, `paidAt`, `monthKey`, `allocations [{monthKey, amount}]`, `method` (`cash`/`upi`/`bank`/`card`/`online`), `reference`, `razorpayOrderId` (indexed), `status` (`pending`/`success`/`failed`), `selfPaid`, `archivedAt`, `notes`. Index: `{customer, paidAt:-1}` | `customer` -> `Customer`, `createdBy` -> `User` |
| **`MilkCollection`** | `milkcollections` | Morning/evening milk procurement record from farmers | `collectionNumber` (unique, sparse), `pricingType` (`fat_snf`/`fixed`), `collectionDate`, `session` (`morning`/`evening`), `fatPercentage`, `snf`, `quantity`, `ratePerLiter`, `snfBonus`, `totalAmount`, `paymentMonth`, `isPaid`, `paidAt`, `notes`. Index: `{farmer, collectionDate:-1}` | `farmer` -> `Farmer`, `createdBy`/`tenantId` -> `User` |
| **`FarmerPayment`** | `farmerpayments` | Cash/UPI/Bank/Adjustment payout made to farmers | `amount`, `paidAt`, `method` (`cash`/`upi`/`bank`/`adjustment`), `reference`, `notes`, `allocations [{monthKey, amount}]`. Index: `{farmer, paidAt:-1}` | `farmer` -> `Farmer`, `createdBy`/`tenantId` -> `User` |
| **`MonthlyPaymentLedger`** | `monthlypaymentledgers` | Monthly payment settlement summary per entity | `entityType` (`customer`/`farmer`/`employee`), `entityId`, `monthKey`, `totalAmount`, `paidAmount`, `status` (`unpaid`/`partial`/`paid`), `paidAt`, `notes`. Unique index: `{entityType, entityId, monthKey}` | `entityId` -> polymorphic entity, `createdBy` -> `User` |
| **`MonthlyNotificationLog`** | `monthlynotificationlogs` | Audit log for monthly Email/WhatsApp/In-App reminders | `recipientType` (`customer`/`farmer`/`employee`), `recipientId`, `channel` (`email`/`whatsapp`/`in_app`), `monthKey`, `messageType` (`payment_reminder`/`milk_summary`/`salary`/`billing`), `status` (`pending`/`sent`/`failed`), `message`, `error`, `sentAt`. Index: `{recipientType, recipientId, monthKey, channel}` | `userId`/`createdBy` -> `User` |
| **`Notification`** | `notifications` | In-app notifications & message threads | `type` (`low_stock`/`new_order`/`payment`/`system`), `title`, `message`, `data` (Mixed), `isRead`, `priority` (`low`/`medium`/`high`). Indexes: `{recipient, isRead, createdAt:-1}`, `{tenantId, isRead, createdAt:-1}` | `recipient`/`tenantId` -> `User` |
| **`Expense`** | `expenses` | Business operating expenses | `title`, `category` (`utilities`/`salary`/`packaging`/`delivery`/`raw_material`/`transport`/`maintenance`/`marketing`/`other`), `amount`, `expenseDate`, `paymentMode` (`cash`/`upi`/`bank`/`card`), `reference`, `notes`, `isDeleted` | `createdBy`/`tenantId` -> `User` |
| **`Invoice`** | `invoices` | Formal estimate/invoice records (mostly legacy; referenced by `Order.invoice`) | `estimateNumber`, `gst {includeGST, gstRate}`, `items[]`, `estimateDate`, `validityDate`, `subtotal`, `gstAmount`, `total`, `status`, `isDeleted`. Unique index: `{userId, estimateNumber}` | `userId` -> `User`, `company` -> `Company`, `customer` -> `Customer` |
| **`Company`** | `companies` | Company branding/billing profile (legacy; minimal active use) | `name`, `email`, `phone` (unique), `address`, `gst`, `logo`, `signature`, `logoFileId`, `signatureFileId` | `userId` -> `User` |
| **`Blog`** | `blogs` | CMS blog articles | `title`, `slug` (unique), `excerpt`, `content`, `coverImage {url,fileId}`, `tags[]`, `isPublished`, `publishedAt`, `seo {metaTitle,metaDescription,keywords}` | `author`/`createdBy` -> `User` |
| **`BlogComment`** | `blogcomments` | Reader comments & nested replies on blog posts | `name`, `email`, `message`, `isApproved` (default true) | `blog` -> `Blog`, `parent` -> `BlogComment` |
| **`Testimonial`** | `testimonials` | Customer testimonials displayed on storefront | `name`, `role`, `content`, `rating` (1–5), `avatar {url,fileId}`, `isActive`, `sortOrder` | `createdBy` -> `User` |
| **`CmsSetting`** | `cmssettings` | Structured CMS content blocks per section | `section` (unique, enum `CMS_SECTIONS`: `homepage_banners`, `hero`, `homepage`, `testimonials`, `footer`, `seo`, `social_links`, `faq`, `terms`, `privacy_policy`, `refund_policy`, `returns`, `cookies`, `careers`, `press`), `data` (Mixed), `isActive` | `updatedBy` -> `User` |
| **`AppSetting`** | **`settings`** *(custom collection)* | Primary key/value store for store info, delivery rules, payment config, SMTP/Twilio, notification templates | `key` (unique), `value` (Mixed), `group` (`general`/`social`/`delivery`/`seo`/`payment`/`notifications`/etc., indexed), `type` (`global`/`admin`) | `userId` -> `User` |
| **`Setting`** | `settings` *(legacy schema)* | Legacy flat Twilio/Email settings schema (replaced by `AppSetting`) | `type`, `twilioSid`, `twilioAuth`, `twilioNumber`, `emailUser`, `emailPass` | `userId` -> `User` |
| **`SiteStat`** | `sitestats` | Global site views & likes counter | `key` (default `'global'`, unique), `views`, `likes` | None |
| **`StoreLocation`** | **`locations`** *(custom collection)* | Physical store/branch coordinates for store locator & delivery radius checks | `name`, `address`, `city`, `state`, `pincode`, `phone`, `email`, `lat`, `lng`, `isPrimary`, `openingHours`, `isActive`, `isDeleted`. Index: `{lat, lng}` | `createdBy` -> `User` |

---

# 6. API Documentation

All API routes live under `src/app/api/`.  
**Auth Legend:** `Public` = no login required; `Any Auth` = `requireUser(req, [])` (any signed-in user); `Staff` = `ADMIN_ROLES` (`super_admin`, `admin`, `employee`); `Manager` = `MANAGER_ROLES` (`super_admin`, `admin`).

### 6.1 Authentication & Identity
| Endpoint | Methods | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/auth/[...all]` | `GET`, `POST` | Better Auth | Better Auth catch-all (`/sign-in/email`, `/sign-up/email`, `/sign-out`, `/get-session`, etc.) |
| `/api/auth/resolve-login` | `POST` | Public | Maps phone number or email (`{ loginId }`) to the user's account email (incl. `phone.gaugram.local` handles) without enumerating users |
| `/api/auth/register` | `POST` | Manager | Admin-created user account registration |
| `/api/auth/profile` | `GET`, `PUT`, `PATCH` | Any Auth | Reads/updates current user's profile (name, phone, avatar, address) |
| `/api/auth/change-password` | `POST` | Any Auth | Changes signed-in user's password (keeps `users` and `account` in sync) |
| `/api/auth/forgot-password` | `POST` | Public | Generates password reset token & emails reset link |
| `/api/auth/reset-password/[token]` | `POST` | Public | Validates token and updates password in both `users` and `account` |
| `/api/me` | `GET` | Any Auth | Returns current signed-in user context & role/profile metadata |

### 6.2 Catalog, Reviews & Storefront Public Data
| Endpoint | Methods | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/products` | `GET`, `POST` | `GET`: Public, `POST`: Manager | Lists active products (filters: `category`, `featured`/`isFeatured`, `type`/`productType`, `search`, `page`, `limit`, `sortBy`, `sortOrder`) / Creates product |
| `/api/products/[id]` | `GET`, `PUT`, `DELETE` | `GET`: Public, `PUT`/`DELETE`: Manager | Product detail / update / soft delete |
| `/api/products/[id]/reviews` | `GET`, `POST` | `GET`: Public, `POST`: Any Auth (eligible buyer) | Lists approved reviews + rating summary + `canReview` flag / Submits verified-purchase review |
| `/api/reviews/pending` | `GET` | Any Auth | Lists products from user's delivered orders eligible for rating (optional `?orderId=`) |
| `/api/categories` | `GET`, `POST` | `GET`: Public, `POST`: Staff/Manager | Lists categories / Creates category |
| `/api/categories/[id]` | `GET`, `PUT`, `PATCH`, `DELETE` | Manager | Single category CRUD (`DELETE` is hard delete) |
| `/api/delivery/check` | `GET` | Public | Computes `deliveryQuote(lat, lng)` — eligibility, distance (km), max radius, fee, min order |
| `/api/team` | `GET` | Public | Lists employees marked `isTeamMember: true` sorted by `teamSortOrder` |
| `/api/farmers/public` | `GET` | Public | Public farmer highlights for storefront homepage |
| `/api/contact` | `POST` | Public | Submits contact form inquiry |

### 6.3 Orders, Checkout, POS & Delivery OTP
| Endpoint | Methods | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/orders` | `GET`, `POST` | Any Auth (scoped) | `GET`: Staff sees all orders + `?customer`/`?date`/`?from`/`?to` + aggregate `summary`; customers see only their own. `POST`: Creates online order with server-side `priceCart`, `deliveryQuote`, stock decrement, and optional Razorpay order creation |
| `/api/orders/[id]` | `GET` | Any Auth (owner or Staff) | Order detail (includes `deliveryOtp.code` ONLY for the owning customer, never staff) |
| `/api/orders/[id]/status` | `PUT`, `PATCH`, `POST` | Staff | Updates order status (enforces verified Delivery OTP before marking `Delivered` when enabled) |
| `/api/orders/[id]/payment-status` | `PUT`, `PATCH`, `POST` | Staff | Updates payment status (`pending`/`paid`/`failed`/`refunded`) |
| `/api/orders/[id]/cancel` | `POST` | Any Auth (owner or Staff) | Cancels an eligible order |
| `/api/orders/[id]/tracking` | `GET` | Public | Public order tracking by `orderNumber` or `_id` (returns status & `trackingHistory` only) |
| `/api/orders/[id]/delivery-otp` | `GET`, `POST` | Staff | `GET`: Returns OTP status (never digits). `POST`: Issues fresh 6-digit OTP (with 60s cooldown) & dispatches via Email/WhatsApp |
| `/api/orders/[id]/delivery-otp/verify` | `POST` | Staff | Verifies 6-digit OTP against bcrypt hash (max 5 attempts) and marks verified |
| `/api/orders/verify-payment` | `POST` | Any Auth | Verifies Razorpay HMAC signature (`razorpay_order_id|razorpay_payment_id`) and marks order `paid` & `Confirmed` |
| `/api/orders/pos` | `POST` | Staff | Creates item-level POS sale (`POS-*`), validates & decrements stock, supports back-dating (`saleDate`) and `onKhata: true` (mirrors into `CustomerDelivery`) |
| `/api/orders/counter` | `POST` | Staff | Records lump-sum daily counter takings (`CNT-*`) without deducting product stock |

### 6.4 Customers, Khata Ledger & Customer Payments
| Endpoint | Methods | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/customers` | `GET`, `POST` | Manager | Lists customers enriched with live Khata balances (`outstanding`, `currentDue`, `previousDue`) / Creates customer |
| `/api/customers/[id]` | `GET`, `PUT`, `PATCH`, `DELETE` | Manager | Single customer CRUD |
| `/api/customer-deliveries` | `GET`, `POST` | Manager | Lists or logs daily Khata credit deliveries |
| `/api/customer-deliveries/[id]` | `GET`, `PUT`, `PATCH`, `DELETE` | Manager | Single Khata delivery CRUD |
| `/api/customer-ledger` | `GET` | Manager | Summary Khata balances across all customers |
| `/api/customer-ledger/[id]` | `GET` | Manager | Detailed monthly Khata statement for one customer |
| `/api/customer-ledger/[id]/month/[monthKey]` | `DELETE` | Manager | Archives a settled month's deliveries & payments (`archivedAt`) |
| `/api/customer-ledger/me` | `GET` | Any Auth | Signed-in customer's own Khata ledger |
| `/api/customer-payments` | `GET`, `POST` | Manager | Lists or records manual customer Khata payments with `planAllocation` |
| `/api/customer-payments/[id]` | `PUT`, `PATCH`, `DELETE` | Manager | Edits or deletes a Khata payment |
| `/api/customer-payments/me` | `GET`, `POST` | Any Auth | Customer's own Khata payment history & self-pay initiation (creates Razorpay order & `pending` payment) |
| `/api/customer-payments/verify` | `POST` | Any Auth | Verifies Razorpay signature against stored `razorpayOrderId` & marks Khata payment `success` |

### 6.5 Farmers, Milk Collection & Farmer Payments
| Endpoint | Methods | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/farmers` | `GET`, `POST` | Manager | Lists farmers / Creates farmer + synced login account (`createLoginUser`) |
| `/api/farmers/[id]` | `GET`, `PUT`, `PATCH`, `DELETE` | Manager | Single farmer CRUD |
| `/api/farmers/me` | `GET` | Any Auth (Farmer) | Signed-in farmer's own profile |
| `/api/milk-collection` | `GET`, `POST` | Manager | Lists milk entries / Creates entry priced via `priceCollection()` (`fat_snf` or `fixed`) |
| `/api/milk-collection/[id]` | `GET`, `PUT`, `PATCH`, `DELETE` | Manager | Single milk collection entry CRUD |
| `/api/milk-collection/farmer/[id]/ledger` | `GET` | Manager | Monthly milk collection & payout ledger for a specific farmer |
| `/api/milk-collection/me/ledger` | `GET` | Any Auth (Farmer) | Signed-in farmer's own milk & payment ledger |
| `/api/milk-collection/mark-month-paid` | `POST` | Manager | Marks a farmer's month as paid / settles balance |
| `/api/milk-collection/reports/daily` | `GET` | Manager | Daily milk collection aggregation report |
| `/api/milk-collection/reports/monthly-summary` | `GET` | Manager | Monthly milk procurement summary |
| `/api/farmer-payments` | `GET`, `POST` | Manager | Lists or records payouts to farmers with multi-month allocation |
| `/api/farmer-payments/[id]` | `DELETE` | Manager | Deletes a farmer payout record |

### 6.6 Employees, Franchises, Expenses & Analytics
| Endpoint | Methods | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/employees` | `GET`, `POST` | Manager | Lists employees / Creates employee + synced login account |
| `/api/employees/[id]` | `GET`, `PUT`, `PATCH`, `DELETE` | Manager | Single employee CRUD |
| `/api/employees/me` | `GET` | Any Auth | Signed-in employee's own profile (used to resolve `department`) |
| `/api/franchises` | `GET`, `POST` | Manager | Lists / creates franchise accounts (`role: 'franchise'`) |
| `/api/franchises/[id]` | `GET`, `PUT`, `PATCH`, `DELETE` | Manager | Single franchise CRUD |
| `/api/expenses` | `GET`, `POST` | Manager | Lists (supports `from`/`to` on `expenseDate`) / creates operating expense |
| `/api/expenses/[id]` | `GET`, `PUT`, `PATCH`, `DELETE` | Manager | Single expense CRUD (soft delete via `isDeleted`) |
| `/api/analytics/dashboard-stats` | `GET` | Staff/Manager | Overview KPI metrics (revenue, orders, counts, alerts) |
| `/api/analytics/revenue/trends` | `GET` | Manager | Time-series revenue trends for charts |
| `/api/analytics/expenses` | `GET` | Manager | Category-grouped expense analytics |
| `/api/analytics/profit-loss` | `GET` | Manager | Profit & Loss report (revenue vs milk procurement & expenses) |

### 6.7 CMS, Blogs, Stores, Testimonials, Notifications, Settings & Upload
| Endpoint | Methods | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/cms` | `GET` | Public | Fetches all active CMS sections |
| `/api/cms/[section]` | `GET`, `PUT`, `POST`, `PATCH` | `GET`: Public, writes: Manager | Reads or updates a specific CMS section (`CMS_SECTIONS`) |
| `/api/cms/public-stats` & `/api/cms/site-stats` | `GET` | Public | Public counters & site engagement stats |
| `/api/cms/site-view` & `/api/cms/site-like` | `POST` | Public | Increments `SiteStat.views` or `SiteStat.likes` |
| `/api/cms/stores` & `/api/cms/stores/list` | `POST`, `GET` | `GET`: Public, `POST`: Manager | Lists active store locations / creates store branch |
| `/api/cms/stores/[id]` | `PUT`, `PATCH`, `DELETE` | Manager | Updates or deletes a store branch |
| `/api/cms/testimonials` & `/api/cms/testimonials/list` | `GET`, `POST` | `GET`: Public, `POST`: Manager | Lists or creates customer testimonials |
| `/api/cms/testimonials/[id]` | `GET`, `PUT`, `PATCH`, `DELETE` | Manager | Single testimonial CRUD (hard delete) |
| `/api/blogs` | `GET`, `POST` | `GET`: Public, `POST`: Manager | Lists blogs / creates blog article |
| `/api/blogs/[id]` | `GET`, `PUT`, `PATCH`, `DELETE` | `GET`: Public, writes: Manager | Fetches by `_id` or `slug` / updates / deletes blog |
| `/api/blogs/[id]/comments` | `GET`, `POST` | Public | Lists approved blog comments / posts new comment |
| `/api/notifications` | `GET`, `POST` | Any Auth | Lists user's in-app notifications / sends notification |
| `/api/notifications/unread-count` | `GET` | Any Auth | Returns unread notification count |
| `/api/notifications/[id]/read`, `/unread`, `/reply` | `PATCH`/`PUT`/`POST` | Any Auth | Marks read/unread or replies to a notification |
| `/api/monthly-notifications/status` | `GET` | Manager | Checks Email & WhatsApp channel readiness (`channelStatus()`) |
| `/api/monthly-notifications/logs` | `GET` | Manager | Lists `MonthlyNotificationLog` history |
| `/api/monthly-notifications/send` | `POST` | Manager | Manually dispatches monthly notifications for selected audience/month |
| `/api/monthly-notifications/resend/[id]` | `POST` | Manager | Retries a failed notification log entry |
| `/api/monthly-notifications/run-scheduler` | `POST` | Manager | Executes monthly batch on configured `monthly_notify_day` (or with `?force=true`) |
| `/api/settings/public` | `GET` | Public | Returns only `PUBLIC_GROUPS` (`general`, `social`, `delivery`, `seo`) + computed `onlinePaymentEnabled`, `codEnabled`, `currency` (never exposes secrets) |
| `/api/settings/app` | `GET`, `POST` | Manager | Reads/saves `AppSetting` records across all groups |
| `/api/upload` | `POST` | Manager | Server-proxied multipart image upload to ImageKit (`/gaugram/<folder>`, max 10MB) |

---

# 7. Frontend Documentation

### 7.1 Pages & Routes

- **Auth Routes (`src/app/(auth)/`):**
  - `/login`, `/signup`, `/forgot-password`, `/reset-password/[token]`
- **Public Storefront (`src/app/(site)/`, all `force-dynamic` via `src/app/(site)/layout.tsx`):**
  - Core shopping: `/` (Home), `/shop`, `/shop/[id]`, `/cart`, `/checkout`, `/wishlist`, `/track-order`
  - Customer account: `/account`, `/account/orders`, `/account/orders/[id]`, `/account/khata`
  - Content & info: `/about`, `/blog`, `/blog/[slug]`, `/contact`, `/store-locator`, `/faq`, `/careers`, `/press`
  - Legal (CMS-backed): `/terms`, `/privacy-policy`, `/refund-policy`, `/returns`, `/cookies`
- **Dashboard Portal (`src/app/dashboard/`, protected by `DashboardAuthGuard`):**
  - Overview & Sales: `/dashboard`, `/dashboard/pos`, `/dashboard/orders`, `/dashboard/orders/[id]`
  - Catalog: `/dashboard/products`, `/dashboard/products/new`, `/dashboard/products/[id]/edit`, `/dashboard/categories`
  - Customers & Khata: `/dashboard/customers`, `/dashboard/customers/new`, `/dashboard/customers/[id]`, `/dashboard/customers/[id]/edit`, `/dashboard/customer-ledger`, `/dashboard/customer-ledger/[id]`
  - Dairy Procurement: `/dashboard/farmers`, `/dashboard/farmers/new`, `/dashboard/farmers/[id]`, `/dashboard/farmers/[id]/edit`, `/dashboard/milk-collection`
  - People & Staff: `/dashboard/people`, `/dashboard/employees`, `/dashboard/employees/new`, `/dashboard/employees/[id]/edit`, `/dashboard/franchises` (`super_admin` nav), `/dashboard/users` (placeholder)
  - Finance & Comms: `/dashboard/expenses`, `/dashboard/profit-loss`, `/dashboard/notifications`, `/dashboard/monthly-notifications`
  - CMS & Settings: `/dashboard/blogs`, `/dashboard/blogs/new`, `/dashboard/blogs/[id]/edit`, `/dashboard/testimonials`, `/dashboard/homepage`, `/dashboard/locations`, `/dashboard/settings`
  - Self-Service (Farmer/Employee): `/dashboard/my-payments`, `/dashboard/my-profile`, `/dashboard/my-purchases`

### 7.2 Reusable Components
- **Dashboard Framework (`src/components/dashboard/`):** `DashboardShell`, `DashboardAuthGuard`, `Sidebar`, `DashboardHeader`, `OrderNotificationPoller`, `ModulePage`, `PaginatedModulePage`, `DataTable`, `ResourceTable`, `ConfirmDialog`, `RangePicker`, `StatsCards`, `DashboardAnalytics`, `RevenueChart`, `CategoryPieChart`, `DeliveryOtpPanel`, `LedgerPaymentDialog`, `AvatarUploadField`, `SocialLinksField`, and entity forms (`ProductForm`, `CustomerForm`, `FarmerForm`, `EmployeeForm`, `BlogForm`).
- **Storefront Layout (`src/components/layout/`):** `SiteLayout`, `Header`, `Footer`, `MobileNav`, `MobileFooter`, `AccountButton`, `SearchModal`, `Breadcrumb`, `Marquee`, `TemplateStyles`, `ScrollReveal`, `SocialIconLinks`, `PersonSocialLinks`.
- **Storefront Features:** `CartDrawer`, `ShopView`, `ProductCard`, `ProductDetailActions`, `ProductReviews`, `OrderReviewPanel`, `StarRating`, `BlogComments`, `BlogSidebar`, `CmsPageContent`, `LegalPage`, `LocalBusinessJsonLd`, and 14 homepage sections in `src/components/home/`.
- **Generic UI (`src/components/ui/`):** `SafeImage`, `BrandMark`, `ClientOnly`, `FaqAccordion`, `PasswordInput`, `PersonAvatar`, `TemplateCarousel`.

### 7.3 Contexts, Hooks & State Management
- **Public Settings Context (`src/contexts/public-settings-context.tsx`):** Server-hydrated via `src/app/(site)/layout.tsx` (`initialSettings`) so header/footer address, phone, email, and social links render on first paint without flash-of-fallback.
- **Zustand Stores (`src/stores/`):**
  - `cart-store.ts` (`gaugram-cart`): Persisted in `localStorage` with `skipHydration: true` (rehydrated in `src/app/providers.tsx`). Computes per-item GST (`gstPercent`, fallback 5%), subtotal, delivery fee, and total.
  - `wishlist-store.ts` (`gaugram-wishlist`): Persisted product wishlist (`skipHydration: true`).
  - `auth-store.ts`: Compatibility hook (`useAuthStore`) wrapping Better Auth's `useSession()` and `signOut()` + `window.location.assign("/login")`.
- **SWR (`src/app/providers.tsx` & `src/hooks/`):** Global `SWRConfig` uses `src/lib/fetcher.ts` with `revalidateOnFocus: false`. Custom hooks: `useProducts`, `useProduct`, `useCategories`, `useCategory`, `useOrders`, `useOrder`, `useMounted`.

### 7.4 Styling Conventions
- **Dual Styling System:**
  - **Public Storefront:** Loads external template stylesheets via `src/components/layout/TemplateStyles.tsx` (Bootstrap 5, FontAwesome, Animate.css, OwlCarousel, Swiper, `default.css`, `styles.css`, `responsive.css`, Google Fonts `Lobster` & `Poppins`) layered with `src/app/globals.css`.
  - **Dashboard:** Imports `src/styles/dashboard.css` inside `src/app/dashboard/layout.tsx` and uses Tailwind CSS v4 utility classes + `@theme inline` brand tokens (`--color-brand`, `--color-surface`, etc.).
- **Theme Hydration:** `src/app/layout.tsx` injects an inline `<script>` as the first child of `<body>` to apply light/dark mode before first paint across all routes (including auth & 404 pages).
- **Mobile Z-Index & Safe Area Contract (`src/app/globals.css`):** Because `navmenu.css` sets `z-index: 99999` on the mobile bottom bar, overlays use explicit CSS variables (`--z-overlay-backdrop: 100040`, `--z-overlay-panel: 100050`, `--z-modal: 100060`) and `--mobile-footer-clear` (`calc(80px + env(safe-area-inset-bottom, 0px))`).

---

# 8. Authentication and Authorization

### Login & Registration Flows
1. **Standard Customer Signup:** Calls Better Auth `signUp.email`. A `databaseHooks.user.create.after` hook in `src/lib/auth.ts` automatically upserts a matching `Customer` document (never blocking signup on failure; `/api/orders` also upserts as a fallback).
2. **Email or Phone Login:** The login form posts `{ loginId }` to `POST /api/auth/resolve-login`, which maps phone numbers to the user's `email` (including placeholder emails like `<digits>@phone.gaugram.local` generated for farmers/staff without real email addresses) before calling Better Auth `signIn.email`.
3. **Admin-Created Accounts (`src/lib/create-login.ts`):** When admins create farmers, employees, or franchises, `createLoginUser()` hashes the password with `bcryptjs` (cost 12) and writes **both** a `users` document and a Better Auth `account` document (`providerId: 'credential'`). If profile creation fails, `deleteLoginUser()` rolls back both records.
4. **Password Security:** Minimum length is pinned to `8` (`src/lib/auth.ts`). Custom `hash` and `verify` callbacks use `bcryptjs` so legacy accounts continue working seamlessly. `role` and `phone` are marked `input: false` on Better Auth `additionalFields` to prevent privilege escalation or phone hijacking during self-signup.

### Session Management
- **Web:** HTTP-only cookies managed by Better Auth `nextCookies()` plugin.
- **Mobile / External Clients:** `bearer()` plugin allows replaying the session token via `Authorization: Bearer <token>`.
- **Dynamic `trustedOrigins` (`src/lib/auth.ts`):** Trusts `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`, and the incoming request's `Host` header (same-origin match), preventing `403 INVALID_ORIGIN` across preview/production domains.

### Roles & Permissions
Defined in `src/lib/constants.ts`, `src/lib/auth-redirect.ts`, and `src/lib/dashboard/role-nav.ts`:

| Role | Group Membership | Post-Login Home | Dashboard Access |
| :--- | :--- | :--- | :--- |
| `super_admin` | `MANAGER_ROLES`, `ADMIN_ROLES`, `STAFF_ROLES` | `/dashboard` | Full dashboard + `/dashboard/franchises` |
| `admin` | `MANAGER_ROLES`, `ADMIN_ROLES`, `STAFF_ROLES` | `/dashboard` | Full dashboard (except Franchises nav item) |
| `employee` (standard) | `ADMIN_ROLES`, `STAFF_ROLES` | `/dashboard` | `/dashboard`, `/pos`, `/orders`, `/my-profile`, `/my-purchases`, `/notifications` |
| `employee` (`department: "delivery"`) | `ADMIN_ROLES`, `STAFF_ROLES` | `/dashboard` | `/dashboard`, `/orders` (Deliveries), `/my-profile`, `/my-purchases`, `/notifications` |
| `farmer` | `STAFF_ROLES` | `/dashboard` | `/dashboard`, `/my-payments`, `/my-profile`, `/notifications` |
| `customer` / `user` | None (Buyer) | `/account` | Blocked from `/dashboard` (redirected to `/login` or `/account`) |
| `franchise` | Schema-valid role | `/account` *(not in `STAFF_ROLES`)* | Managed by `super_admin` via `/dashboard/franchises` |

### Route Protection
- **Client UI Guard:** `src/components/dashboard/DashboardAuthGuard.tsx` checks `useSession()`, `isStaffRole()`, and `canAccessRoute(pathname, role, department)`.
- **Open Redirect Prevention:** `postAuthDestination()` in `src/lib/auth-redirect.ts` rejects protocol-relative (`//`) and external URLs and blocks cross-role redirects between `/dashboard` and `/account`.
- **Server Enforcement:** Every privileged API route independently enforces `requireUser(request, roles)` — UI hiding is never relied upon for security.

---

# 9. Environment Configuration

> **Security Rule:** Only variable **NAMES** are listed below. Actual values live in `.env` and deployment secrets and must never be committed or exposed.

| Variable Name | Required? | Purpose & Usage |
| :--- | :--- | :--- |
| `MONGODB_URI` | **Required** | MongoDB connection string; **MUST** include explicit `/<dbName>` path (`src/lib/db.ts`, `src/lib/auth.ts`, `scripts/*`) |
| `BETTER_AUTH_SECRET` | **Required** | Cryptographic secret signing Better Auth sessions (read internally by `better-auth`) |
| `BETTER_AUTH_URL` | Recommended | Base URL for Better Auth origin trust (`src/lib/auth.ts`) |
| `NEXT_PUBLIC_APP_URL` | Recommended | Public site URL used for SSR API calls, SEO metadataBase, sitemap/robots, password reset links (`src/lib/api.ts`, `src/app/layout.tsx`, `src/app/api/auth/forgot-password/route.ts`) |
| `VERCEL_URL` | Auto (Vercel) | Fallback server origin when `NEXT_PUBLIC_APP_URL` is unset (`src/lib/api.ts`) |
| `PORT` | Optional | Fallback localhost port for SSR fetches (defaults to `3000`, `src/lib/api.ts`) |
| `API_ALLOWED_ORIGINS` | Optional | Comma-separated CORS allowlist for mobile/WebView clients hitting `/api/*` (`src/proxy.ts`) |
| `IMAGEKIT_PUBLIC_KEY` | Optional | ImageKit public key (present in `.env`; not directly referenced in `src/`) |
| `IMAGEKIT_PRIVATE_KEY` | Optional (for uploads) | Server-only ImageKit private key used to proxy uploads in `src/app/api/upload/route.ts` |
| `IMAGEKIT_URL_ENDPOINT` | Optional | ImageKit endpoint reference (note: `next.config.ts` hardcodes `ik.imagekit.io/shivsuman/**`) |
| `SUPER_ADMIN_EMAIL` | For seeding | Initial super admin email used by `scripts/seed-auth.mjs` |
| `SUPER_ADMIN_PASSWORD` | For seeding | Initial super admin password used by `scripts/seed-auth.mjs` (quote in `.env` if containing `#`) |
| `SUPER_ADMIN_PHONE` | For seeding | Initial super admin phone used by `scripts/seed-auth.mjs` |
| `RAZORPAY_KEY_ID` | Optional (DB fallback) | Razorpay public Key ID (`AppSetting` `razorpay_key_id` takes precedence, `src/lib/app-settings.ts`) |
| `RAZORPAY_KEY_SECRET` | Optional (for Razorpay) | **Env-only secret** for creating orders & verifying HMAC payment signatures (NEVER stored in DB, `src/lib/app-settings.ts`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Optional (DB fallback) | Fallback SMTP credentials for Nodemailer (`AppSetting` values take precedence, `src/lib/notify-channels.ts`) |
| `TWILIO_SID`, `TWILIO_AUTH`, `TWILIO_WHATSAPP_FROM` | Optional (DB fallback) | Fallback Twilio credentials for WhatsApp (`AppSetting` values take precedence, `src/lib/notify-channels.ts`) |
| `MONTHLY_NOTIFY_DAY` | Optional (DB fallback) | Day of month (1–28) for monthly notification scheduler (`AppSetting` `monthly_notify_day` takes precedence, defaults to `1`, `src/app/api/monthly-notifications/run-scheduler/route.ts`) |

---

# 10. Development Setup

### Prerequisites
- **Node.js:** `20+` (required for Next.js 16, React 19, and native `--env-file=.env` script support)
- **Package Manager:** `npm` (`package-lock.json` is committed)
- **Database:** Local or cloud MongoDB instance with database name in `MONGODB_URI`

### Core Commands
```bash
# 1. Install dependencies
npm install

# 2. Start development server (Next.js 16 Turbopack at http://localhost:3000)
npm run dev

# 3. TypeScript type checking (no emit)
npx tsc --noEmit

# 4. Run ESLint
npm run lint

# 5. Production build & start
npm run build
npm run start
```

### Database Seeding & Maintenance Scripts
All scripts in `scripts/` are idempotent and use Node's built-in `--env-file`:
```bash
# Seed super admin, enforce sparse phone index, backfill better-auth credential accounts
node --env-file=.env scripts/seed-auth.mjs

# Audit or repair missing farmer/customer user linkages & placeholder emails
node --env-file=.env scripts/backfill-roles.mjs           # dry-run report
node --env-file=.env scripts/backfill-roles.mjs --apply   # apply changes

# Audit or rebuild partial unique indexes on farmers.farmerCode & employees.employeeCode
node --env-file=.env scripts/fix-code-indexes.mjs
node --env-file=.env scripts/fix-code-indexes.mjs --apply

# Audit or repair historical milk collection amounts & rebuild farmer balances
node --env-file=.env scripts/repair-milk-amounts.mjs
node --env-file=.env scripts/repair-milk-amounts.mjs --apply
```

### Testing & IDE Configuration
- **Automated Tests:** Not Verified / None configured in `package.json`.
- **VS Code:** Configured via `.vscode/extensions.json`, `.vscode/settings.json`, and `.vscode/launch.json` (workspace TypeScript SDK, ESLint save action, Tailwind `cn`/`cva` classRegex, Next.js debug profiles).

---

# 11. Existing Features and Workflows

1. **Online Shopping, Delivery Radius Check & Checkout:**
   - Customer adds items to `useCartStore` (`src/stores/cart-store.ts`).
   - `/checkout` calls `GET /api/delivery/check?lat=&lng=` (`src/lib/delivery-quote.ts`) which computes Haversine distance to the nearest store (`AppSetting` main store + `StoreLocation` branches).
   - `POST /api/orders` re-prices every line from the `Product` collection via `priceCart()` (supports decimal quantities like `0.5` LTR), re-checks radius & `minimum_order`, creates the `Order`, decrements `Product.stockQty`, and — if `paymentMethod === "Razorpay"` — calls `createRazorpayOrder()`.
   - After Razorpay popup completion, client posts signature details to `POST /api/orders/verify-payment` -> verified via `verifyRazorpaySignature()` -> order marked `paid` & `Confirmed`.
2. **Proof-of-Delivery 6-Digit OTP:**
   - Controlled by `delivery_otp_enabled` & `delivery_otp_ttl_minutes` settings (`src/lib/delivery-otp.ts`).
   - Staff triggers `POST /api/orders/[id]/delivery-otp` (60s resend cooldown) -> generates cryptographic 6-digit OTP -> stores `code` (`select: false`) and bcrypt `codeHash` -> sends via Email/WhatsApp (and displays to customer on `/account/orders/[id]`).
   - Delivery staff enters code at `POST /api/orders/[id]/delivery-otp/verify` (max 5 attempts) before `PUT /api/orders/[id]/status` permits transitioning to `Delivered`.
3. **Verified-Purchase Product Reviews:**
   - `GET /api/products/[id]/reviews` checks `findEligibleOrder()` (`src/lib/reviews.ts`) to confirm the user has a `Delivered` order containing the product.
   - `POST /api/products/[id]/reviews` enforces a unique index `{ product, order, user }` (1 review per product per delivered order).
4. **POS & Counter Sales:**
   - **Itemized POS (`POST /api/orders/pos`, `/dashboard/pos`):** Validates stock (`checkStock: true`), supports manual discount & back-dated `saleDate` (disables timestamps via `order.$timestamps(false)`), decrements stock. If `onKhata: true`, leaves order `pending` and automatically inserts a linked `CustomerDelivery` row.
   - **Quick Counter (`POST /api/orders/counter`):** Records lump-sum daily cash/UPI takings (`CNT-*`) without modifying inventory.
5. **Customer Monthly Khata (Credit Ledger):**
   - Admins log credit deliveries (`POST /api/customer-deliveries`) or POS Khata sales, and record payments (`POST /api/customer-payments`).
   - `planAllocation()` (`src/lib/payment-plan.ts`) splits payments across oldest unpaid months (`applyTo: 'oldest'`) or a target month (`'current'` or `'YYYY-MM'`), shared identically between UI preview (`LedgerPaymentDialog`) and API writes.
   - Customers view their ledger at `/account/khata` (`GET /api/customer-ledger/me`) and can self-pay via Razorpay (`POST /api/customer-payments/me` -> `POST /api/customer-payments/verify`).
   - Settled months can be archived via `DELETE /api/customer-ledger/[id]/month/[monthKey]`.
6. **Farmer Milk Collection & Payout Ledger:**
   - Admins record morning/evening collections at `/dashboard/milk-collection` (`POST /api/milk-collection`).
   - Priced via `src/lib/milk-pricing.ts`: either `fixed` (`qty × rate`) or `fat_snf` (`qty × fat% × perFatRate + snfBonus`, where `snfBonus = (snf - 8.5) * 0.5 * qty` when `snf > 8.5`, with tiered default FAT rates).
   - Farmers sign in via phone number and inspect their monthly statement at `/dashboard/my-payments` (`GET /api/milk-collection/me/ledger`).
   - Admins record payouts via `POST /api/farmer-payments` (with multi-month `planAllocation`) or settle months via `POST /api/milk-collection/mark-month-paid`.
7. **Monthly Notifications (Email & WhatsApp):**
   - `src/lib/notify-channels.ts` reads credentials & toggles from `AppSetting` (falling back to `.env`), dispatches via Nodemailer SMTP and Twilio WhatsApp REST API (auto-prefixing `+91` for 10-digit Indian numbers), renders `{name}`, `{amount}`, `{month}`, `{business}` templates, and records every attempt in `MonthlyNotificationLog`.
   - Triggered manually (`/api/monthly-notifications/send`), retried individually (`/resend/[id]`), or invoked via scheduler endpoint (`/run-scheduler`).
8. **CMS, Blog & Dynamic Settings:**
   - Dashboard manages homepage slides/offers (`/dashboard/homepage`), blogs (`/dashboard/blogs`), testimonials (`/dashboard/testimonials`), branch locations (`/dashboard/locations`), and grouped settings (`/dashboard/settings`). Public pages render live settings on every request (`export const dynamic = "force-dynamic"`).

---

# 12. Current Issues and Pending Work

1. **ESLint Errors & Warnings (332 total in `src/`):**
   - **281 errors:** Mostly `@typescript-eslint/no-explicit-any` across API routes, `src/lib/*`, and `src/stores/auth-store.ts`; plus `react-hooks/set-state-in-effect` in `src/app/(site)/account/khata/page.tsx:67` and `@next/next/no-html-link-for-pages` (`<a href="/shop/">`) in `src/app/(site)/checkout/page.tsx:197`.
   - **51 warnings:** Mostly `@next/next/no-img-element` (`<img>` instead of `next/image`) and a few unused variables (`src/lib/api.ts`, `src/lib/monthly-notify.ts`, `src/lib/services/cms.ts`, `src/lib/services/products.ts`, unused eslint-disable in `src/lib/db.ts:27`).
2. **Unused Dependencies in `package.json`:**
   - `@radix-ui/*` (10 packages), `react-hook-form`, `@hookform/resolvers`, `zod`, and `framer-motion` have **0 imports** in `src/`.
   - `axios` is imported only once as a TypeScript type (`import type { AxiosError }`) in `src/lib/utils.ts` after `src/lib/api.ts` migrated to native `fetch`.
3. **Leftover / Dead Files:**
   - `src/app/shared/components/site-header/` and `site-footer/` contain empty Angular-style files (`.component.ts/.html/.scss`) that are unused in Next.js.
4. **Incomplete / Placeholder Features:**
   - `/dashboard/users` (`src/app/dashboard/users/page.tsx`) is a static text notice rather than a functional user management screen.
   - Storefront coupon code redemption is not implemented on the backend (`cart-store.ts` holds `couponCode`/`couponDiscount`, but `POST /api/orders` forces `discount: 0`).
   - Multi-tenancy (`tenantId` fields on models + Franchises UI) is not enforced as a full tenant-scoped query filter across all API routes.
   - Monthly notification scheduler (`POST /api/monthly-notifications/run-scheduler`) requires an external cron job (e.g., Vercel Cron / GitHub Actions) or manual dashboard trigger; no in-process cron daemon runs inside Next.js.
   - `next.config.ts` hardcodes ImageKit `remotePatterns` pathname to `/shivsuman/**` rather than deriving it dynamically from `IMAGEKIT_URL_ENDPOINT`.
5. **No Automated Test Suite:**
   - No unit, integration, or E2E test setup exists.
6. **TODO / FIXME Comments:**
   - Verified via repo-wide search: **0** `TODO`, `FIXME`, `HACK`, `XXX`, or `DEPRECATED` comments currently exist in `src/` or `scripts/`.
7. **Local Dev Environment Note:**
   - Next.js Turbopack logs a slow filesystem warning on Windows drive `F:\` (`F:\gaugram\gaugram\.next/dev`).

---

# 13. Coding Conventions

- **Naming:**
  - React components & Mongoose models: `PascalCase` (`ProductForm.tsx`, `MilkCollection.ts`).
  - Utilities, hooks, stores, API folders, and routes: `kebab-case` (`api-crud.ts`, `customer-ledger.ts`, `milk-collection/`), hooks prefixed with `use` (`useProducts.ts`).
  - Path aliases: Always use `@/*` (mapped to `./src/*` in `tsconfig.json`).
- **Next.js 16 Conventions:**
  - Read `AGENTS.md` and `node_modules/next/dist/docs/` before modifying framework APIs.
  - Dynamic route params are async promises: `ctx: { params: Promise<{ id: string }> }` -> `const { id } = await ctx.params;`.
  - Network interception uses `src/proxy.ts` exporting `proxy()`, not `middleware.ts`.
- **API Route Pattern:**
  - Prefer `src/lib/api-crud.ts` helpers (`ok`, `fail`, `duplicateFail`, `requireUser`, `buildListQuery`, `paginationOf`, `listHandler`, `createHandler`, `getOneHandler`, `updateHandler`, `deleteHandler`).
  - Always `await connectDB()` before Mongoose queries.
  - Use soft deletes (`isDeleted: true` or `status: 'inactive'`) on business records (orders, products, farmers, expenses) so historical ledgers are never orphaned.
  - Validate `mongoose.isValidObjectId(id)` before `findById` lookups.
- **Error Handling & Validation:**
  - APIs wrap handlers in `try/catch` and return structured `{ status: false, message }` with explicit HTTP codes (`400`, `401`, `403`, `404`, `409`, `500`, `503`).
  - Client UI extracts error messages via `getApiErrorMessage(err)` (`src/lib/utils.ts`) and displays feedback with `sonner` (`toast.success` / `toast.error`).
  - Input validation is currently performed via explicit server-side TypeScript checks and Mongoose schema validators (not Zod).
- **Date & Timezone Handling:**
  - Never use `date.toISOString().slice(0, 10)` for local dates (causes off-by-one day bugs in IST before 05:30 AM). Always use `toDateInput()` from `src/lib/utils.ts`.
- **Self-Documenting Rationale Comments:**
  - Existing code uses concise block comments explaining *why* invariants exist (e.g., security fixes, index rules, pricing parity). Maintain this standard.

---

# 14. Important Dependencies

### Critical — Do Not Replace Without Strong Justification
| Package | Why It Is Critical |
| :--- | :--- |
| `next@16.2.6` & `react@19.2.4` | Entire routing, SSR, RSC, API handler, and `proxy.ts` architecture depends on Next.js 16 & React 19. |
| `better-auth` & `@better-auth/mongo-adapter` | Powers web cookie auth, mobile Bearer token auth, `users`/`account` collection wiring, and signup lifecycle hooks. |
| `mongoose` & `mongodb` | All 27 data models, aggregations, indexes, and Better Auth adapter rely directly on these drivers. |
| `bcryptjs` | Existing password hashes in `users`/`account` and delivery OTP hashes (`delivery-otp.ts`) are bcrypt hashes; changing algorithms breaks existing logins. |
| `zustand` | Manages persisted storefront cart (with per-product GST calculations) and wishlist state. |
| `swr` | Provides client data caching & revalidation hooks (`useProducts`, `useCategories`, `useOrders`). |
| `@tanstack/react-table` | Powers 17+ dashboard data tables via `DataTable` and `ResourceTable`. |
| `nodemailer` | Handles SMTP email delivery for monthly statements, password resets, and delivery OTPs. |
| `sonner` | Unified toast feedback across 33+ files. |
| `recharts` & `swiper` | Dashboard analytics charts (`RevenueChart`, `CategoryPieChart`) and storefront carousels. |
| `tailwindcss@4` & `tailwind-merge` / `clsx` | Core dashboard styling and `cn()` utility. |

---

# 15. AI Development Instructions

Future AI assistants and developers modifying this repository **MUST** follow these rules:

1. **Always understand existing code before modifying it:** Inspect the target file, its callers, and related lib helpers before editing. For Next.js 16 APIs, consult `AGENTS.md` and `node_modules/next/dist/docs/`.
2. **Reuse existing components, functions, and utilities:**
   - API helpers: `src/lib/api-crud.ts`, `src/lib/api.ts`
   - Pricing & quoting: `src/lib/order-pricing.ts`, `src/lib/milk-pricing.ts`, `src/lib/delivery-quote.ts`, `src/lib/payment-plan.ts`
   - Auth & accounts: `src/lib/create-login.ts`, `src/lib/auth-redirect.ts`, `src/lib/dashboard/role-nav.ts`
   - Dates & formatting: `src/lib/utils.ts` (`toDateInput`, `formatPrice`, `formatDate`, `cn`, `toBool`)
   - Dashboard UI: `DashboardShell`, `ResourceTable`, `DataTable`, `ConfirmDialog`, `PaginatedModulePage`
3. **Follow the existing project architecture:** Keep server-only business logic in `src/lib/`, route handlers in `src/app/api/`, and maintain the dual styling separation (Bootstrap/template CSS for `(site)`, Tailwind + `dashboard.css` for `/dashboard`).
4. **Avoid unnecessary new dependencies:** Check `package.json` and native Web/Node APIs (`fetch`, `crypto`, `Intl`) before adding packages.
5. **Never break existing functionality:**
   - Keep `users` and `account` collections synchronized whenever creating users or updating passwords (`src/lib/create-login.ts`).
   - Never select `-deliveryOtp` as a whole subtree on `Order` queries (collides with `select: false` on `deliveryOtp.code` — exclude `-deliveryOtp.code -deliveryOtp.codeHash` explicitly).
   - Never return `deliveryOtp.code` to staff routes.
   - Never trust client-supplied prices, delivery charges, or online order discounts; compute them server-side.
6. **Keep changes minimal and focused:** Do not refactor unrelated files or reformat untouched code.
7. **Check related files before changing anything:** Changes to models may require checking `src/types/index.ts`, `src/lib/dashboard/types.ts`, API routes, and ledger calculators. Changes to roles must check `src/lib/constants.ts`, `src/lib/auth-redirect.ts`, and `src/lib/dashboard/role-nav.ts`.
8. **Verify changes with appropriate tests or builds:** Run `npx tsc --noEmit` and `npm run lint` (or targeted ESLint on modified files) and verify critical flows after changes.
9. **Never expose environment secrets:** Never print, log, commit, or return `BETTER_AUTH_SECRET`, `MONGODB_URI`, `RAZORPAY_KEY_SECRET`, `IMAGEKIT_PRIVATE_KEY`, `SMTP_PASSWORD`, or `TWILIO_AUTH` in client code or public API responses (`/api/settings/public`).
10. **Do not duplicate existing functionality:** Before creating a new endpoint, model, or utility, search `src/app/api/`, `src/lib/`, and `src/components/` first.

---

# 16. Important Technical Decisions

1. **Unified Next.js 16 Monolith:** Rather than maintaining a separate Express backend, all REST endpoints run as Next.js Route Handlers sharing TypeScript types and pure pricing/allocation libraries directly with the frontend.
2. **Single Source of Truth for Financial Calculations:**
   - `src/lib/milk-pricing.ts` (`calculateMilkPreview` / `priceCollection`) is shared between the dashboard form preview and `POST /api/milk-collection` so previews always match persisted totals.
   - `src/lib/payment-plan.ts` (`planAllocation`) is shared between `LedgerPaymentDialog` and Khata/Farmer payment APIs.
   - `src/lib/delivery-quote.ts` (`deliveryQuote`) is shared between `/api/delivery/check` and `POST /api/orders`.
   - `src/lib/order-pricing.ts` (`priceCart`) prices online & POS orders directly from the database.
3. **Shared `users` Collection Between Mongoose & Better Auth:** Configured via `user.modelName: "users"` in `src/lib/auth.ts` with sparse unique indexes on `email`/`phone` and bcrypt verification so legacy accounts and foreign key references (`Farmer.user`, `Employee.user`, `Customer.user`, `Order.user`) remain intact.
4. **DB-First Settings with Env Fallback (Except Payment Secret):** `AppSetting` (`settings` collection) allows admins to update store details, delivery radius/fees, Razorpay Key ID, SMTP, and Twilio config without redeploying, while `RAZORPAY_KEY_SECRET` is strictly restricted to environment variables (`src/lib/app-settings.ts`).
5. **Force-Dynamic Public Layout (`src/app/(site)/layout.tsx`):** Intentionally opts public storefront pages out of build-time static freezing so dashboard changes to store address, contact info, social links, or payment toggles appear immediately on first SSR paint without requiring a rebuild.
6. **Security-First Proxying & Guards:**
   - ImageKit uploads are proxied via `POST /api/upload` so `IMAGEKIT_PRIVATE_KEY` never reaches the browser.
   - Better Auth `additionalFields` (`role`, `phone`) set `input: false` to block self-signup privilege escalation.
   - `authClient.baseURL` uses `window.location.origin` in the browser and `trustedOrigins()` validates incoming `Host` headers to support multi-domain deployments cleanly without disabling CSRF origin checks.
7. **Known Constraints:**
   - `MONGODB_URI` must include an explicit database name path (`/gaugram`); omitting it intentionally throws at startup.
   - External scheduling is required to trigger `/api/monthly-notifications/run-scheduler` automatically on `monthly_notify_day`.
   - Storefront and dashboard use distinct CSS stacks; avoid leaking Bootstrap rules into dashboard components or Tailwind resets into storefront template sections.
