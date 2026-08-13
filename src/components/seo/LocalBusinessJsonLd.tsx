import type { PublicSettings } from "@/lib/services/public-settings";
import type { StoreLocation } from "@/lib/services/cms";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

function str(value: unknown) {
  const s = String(value ?? "").trim();
  return s || undefined;
}

/**
 * Tells search engines this is a real shop with an address, a phone number and
 * opening hours — that is what puts the map card and "Open now" next to a local
 * result. Everything comes from the dashboard settings and the saved store, so
 * editing those updates what Google sees.
 */
export function LocalBusinessJsonLd({
  settings,
  store,
}: {
  settings: PublicSettings;
  store?: StoreLocation | null;
}) {
  const name = str(settings.business_name) || "GauGram Dairy & Bakery";
  const phone = str(settings.support_phone) || str(store?.phone);
  const email = str(settings.support_email);
  const address = str(settings.company_address) || str(store?.address);
  const hours = str(settings.business_hours) || str(store?.openingHours);

  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Bakery",
    name,
    url: SITE_URL,
    image: `${SITE_URL}/assets/images/logo.png`,
    description: str(settings.footer_text),
    priceRange: "₹₹",
    servesCuisine: "Dairy & Bakery",
  };

  if (phone) data.telephone = phone;
  if (email) data.email = email;
  if (hours) data.openingHours = hours;

  if (address) {
    data.address = {
      "@type": "PostalAddress",
      streetAddress: address,
      addressLocality: "Kota",
      addressRegion: "Rajasthan",
      addressCountry: "IN",
    };
  }

  if (store?.latitude != null && store?.longitude != null) {
    data.geo = {
      "@type": "GeoCoordinates",
      latitude: store.latitude,
      longitude: store.longitude,
    };
  }

  const social = [settings.instagram_url, settings.facebook_url, settings.youtube_url]
    .map(str)
    .filter(Boolean);
  if (social.length) data.sameAs = social;

  return (
    <script
      type="application/ld+json"
      // Server-rendered from our own database, never from user input.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
