import { SiteLayout } from "@/components/layout/SiteLayout";
import { getPublicSettings } from "@/lib/services/public-settings";

// Resolve settings on the server so the header and footer render the real
// address, phone and email on first paint instead of their fallbacks.
export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getPublicSettings().catch(() => ({}));

  return <SiteLayout initialSettings={settings}>{children}</SiteLayout>;
}
