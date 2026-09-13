import { StoreLocation } from '@/lib/models';
import { readSettings, asBool, asNumber } from '@/lib/app-settings';
import { storeInfoFromSettings } from '@/lib/store-info';

const EARTH_KM = 6371;

export function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.sqrt(h));
}

export interface DeliveryQuote {
  /** False when there is nowhere to measure from — treat delivery as unavailable. */
  configured: boolean;
  allowed: boolean;
  distanceKm: number | null;
  maxRadiusKm: number;
  deliveryFee: number;
  deliveryChargeEnabled: boolean;
  minimumOrder: number;
}

/**
 * Every point the shop delivers from: the main store held in Settings, plus any
 * extra branches in StoreLocation. Nearest one wins, so a second branch widens
 * coverage rather than shrinking it.
 */
async function originPoints(): Promise<{ lat: number; lng: number }[]> {
  const points: { lat: number; lng: number }[] = [];

  const settings = await readSettings(['store_latitude', 'store_longitude']);
  const main = storeInfoFromSettings(settings);
  if (main.latitude != null && main.longitude != null) {
    points.push({ lat: main.latitude, lng: main.longitude });
  }

  const branches = await StoreLocation.find({
    isActive: { $ne: false },
    isDeleted: { $ne: true },
  })
    .select('lat lng')
    .lean();

  for (const b of branches as { lat?: number; lng?: number }[]) {
    if (Number.isFinite(b.lat) && Number.isFinite(b.lng)) {
      points.push({ lat: b.lat as number, lng: b.lng as number });
    }
  }

  return points;
}

/**
 * The single place delivery distance, eligibility and fee are decided.
 *
 * `/api/delivery/check` quotes this to the customer at checkout and the order
 * route charges from it. They used to disagree in two ways that both cost money:
 * the order route took `deliveryCharge` from the request body, and the checkout
 * page never sent one — so the fee shown in the summary was never billed.
 */
export async function deliveryQuote(lat?: number, lng?: number): Promise<DeliveryQuote> {
  const s = await readSettings([
    'delivery_radius_km',
    'delivery_fee',
    'minimum_order',
    'delivery_charge_enabled',
  ]);
  const maxRadiusKm = asNumber(s.delivery_radius_km, 2);
  const minimumOrder = asNumber(s.minimum_order, 0);
  // The toggle decides whether a fee applies at all; the amount is separate.
  const deliveryChargeEnabled = asBool(s.delivery_charge_enabled, asNumber(s.delivery_fee, 0) > 0);
  const fee = deliveryChargeEnabled ? asNumber(s.delivery_fee, 0) : 0;

  const base = {
    maxRadiusKm,
    minimumOrder,
    deliveryChargeEnabled,
  };

  const origins = await originPoints();
  if (!origins.length) {
    return { ...base, configured: false, allowed: false, distanceKm: null, deliveryFee: 0 };
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    // No customer coordinates: the address cannot be checked, so quote the fee
    // without claiming the distance is known.
    return { ...base, configured: true, allowed: true, distanceKm: null, deliveryFee: fee };
  }

  const distanceKm = Math.min(
    ...origins.map((o) => haversineKm(lat as number, lng as number, o.lat, o.lng))
  );
  const allowed = distanceKm <= maxRadiusKm;

  return {
    ...base,
    configured: true,
    allowed,
    distanceKm: Number(distanceKm.toFixed(2)),
    deliveryFee: allowed ? fee : 0,
  };
}
