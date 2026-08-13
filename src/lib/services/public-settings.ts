import { fetchApi } from "@/lib/api";

export type PublicSettings = Record<string, unknown>;

// Cached in the browser only. On the server this module lives for the whole
// process, so caching there would pin the site to whatever settings were in
// place at boot and ignore every later edit from the dashboard.
let cached: PublicSettings | null = null;

export async function getPublicSettings(force = false) {
  const isBrowser = typeof window !== "undefined";
  if (isBrowser && cached && !force) return cached;

  const settings = await fetchApi<PublicSettings>("/settings/public");
  if (isBrowser) cached = settings;
  return settings;
}

export async function submitContactForm(body: {
  name: string;
  email?: string;
  phone?: string;
  subject?: string;
  message: string;
}) {
  const { postApi } = await import("@/lib/api");
  return postApi("/contact", body);
}

export interface DeliveryCheckResult {
  allowed: boolean;
  eligible?: boolean;
  distanceKm?: number;
  maxRadiusKm?: number;
  message?: string;
  deliveryFee?: number;
  deliveryChargeEnabled?: boolean;
  minimumOrder?: number;
}

export async function checkDelivery(lat: number, lng: number) {
  const result = await fetchApi<DeliveryCheckResult>("/delivery/check", { lat, lng });
  return {
    ...result,
    eligible: result.allowed ?? result.eligible,
  };
}
