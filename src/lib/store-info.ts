import type { PublicSettings } from "@/lib/services/public-settings";

/**
 * The main store's public details, derived from Dashboard → Settings.
 *
 * Contact and Store Locator both read this. They used to derive it separately —
 * Contact from these settings, Store Locator from the StoreLocation collection —
 * so the two screens held the same fact twice and editing one left the other
 * pointing somewhere else entirely.
 *
 * Settings is the single source for the main store. StoreLocation records are
 * for *additional* branches only.
 */
export interface StoreInfo {
  name: string;
  address: string;
  phone: string;
  email: string;
  hours: string;
  latitude?: number;
  longitude?: number;
}

/** Fallback when Settings → Business Name is blank. Matches LocalBusinessJsonLd. */
export const STORE_NAME = "GauGram Dairy & Bakery";

/**
 * Only used when Settings has no coordinates saved yet — a generic Kota centre
 * so the map still renders. Deliberately never written to the database: a
 * placeholder that gets saved is indistinguishable from a real address.
 */
export const FALLBACK_COORDS = { latitude: 25.18, longitude: 75.86 };

/**
 * `Number(undefined)` is NaN and `Number("")` is 0, so blanks are screened out
 * explicitly rather than with a truthiness check — which would also reject a
 * legitimate 0 on the equator or the prime meridian.
 */
function coord(value: unknown): number | undefined {
  if (value === undefined || value === null || String(value).trim() === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

export function storeInfoFromSettings(settings: PublicSettings): StoreInfo {
  return {
    name: String(settings.business_name || STORE_NAME),
    address: String(settings.company_address ?? "Kaithoon, Kota, Rajasthan 325001"),
    phone: String(settings.support_phone ?? "+91-9057760469"),
    email: String(settings.support_email ?? "support@gaugram.in"),
    hours: String(settings.business_hours ?? "9:00 AM – 9:00 PM"),
    latitude: coord(settings.store_latitude),
    longitude: coord(settings.store_longitude),
  };
}
