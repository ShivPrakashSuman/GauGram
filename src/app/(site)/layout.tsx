import { SiteLayout } from "@/components/layout/SiteLayout";
import { TemplateStyles } from "@/components/layout/TemplateStyles";
import { getPublicSettings } from "@/lib/services/public-settings";

/**
 * Every page under this layout renders per request.
 *
 * The header and footer read the shop's address, phone, email and social links
 * from Settings, and this layout resolves them. Without this, the pages Next
 * could prerender — shop, cart, contact, wishlist, track-order — froze whatever
 * those settings happened to be at build time, so editing them in the dashboard
 * changed the home page but left the rest of the site showing stale details
 * until the next deploy. `PublicSettingsProvider` never refetches on the client
 * when it was handed server values, so nothing corrected it after hydration
 * either.
 *
 * The cost is small: the pages that were static are client-rendered lists and
 * carts that fetch their own data anyway.
 */
export const dynamic = "force-dynamic";

// Resolve settings on the server so the header and footer render the real
// address, phone and email on first paint instead of their fallbacks.
export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getPublicSettings().catch(() => ({}));

  return (
    <>
      <TemplateStyles />
      <SiteLayout initialSettings={settings}>{children}</SiteLayout>
    </>
  );
}
