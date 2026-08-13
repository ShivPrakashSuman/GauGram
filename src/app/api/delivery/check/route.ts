import { connectDB } from '@/lib/db';
import { AppSetting, StoreLocation } from '@/lib/models';
import { ok, fail } from '@/lib/api-crud';
import { readSettings, asBool, asNumber } from '@/lib/app-settings';

const EARTH_KM = 6371;

function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.sqrt(h));
}

async function numberSetting(key: string, fallback: number) {
  const row = await AppSetting.findOne({ key }).lean();
  const value = Number((row as { value?: unknown } | null)?.value);
  return Number.isFinite(value) ? value : fallback;
}

// Public: checkout asks this before the customer has an account.
export async function GET(request: Request) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const lat = Number(searchParams.get('lat'));
    const lng = Number(searchParams.get('lng'));
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return fail('lat and lng are required', 400);

    const stores = await StoreLocation.find({ isActive: { $ne: false }, isDeleted: { $ne: true } })
      .select('name lat lng')
      .lean();

    if (!stores.length) return fail('No store location is configured yet', 503);

    const s = await readSettings([
      'delivery_radius_km', 'delivery_fee', 'minimum_order', 'delivery_charge_enabled',
    ]);
    const maxRadiusKm = asNumber(s.delivery_radius_km, 2);
    const minimumOrder = asNumber(s.minimum_order, 0);
    // The toggle decides whether a fee applies at all; the amount is separate.
    const chargeEnabled = asBool(s.delivery_charge_enabled, asNumber(s.delivery_fee, 0) > 0);
    const deliveryFee = chargeEnabled ? asNumber(s.delivery_fee, 0) : 0;

    // Nearest store wins — a second branch should widen coverage, not shrink it.
    const distanceKm = Math.min(
      ...stores.map((s: any) => haversineKm(lat, lng, Number(s.lat), Number(s.lng)))
    );
    const allowed = distanceKm <= maxRadiusKm;

    return ok(
      {
        allowed,
        eligible: allowed,
        distanceKm: Number(distanceKm.toFixed(2)),
        maxRadiusKm,
        deliveryFee: allowed ? deliveryFee : 0,
        deliveryChargeEnabled: chargeEnabled,
        minimumOrder,
        message: allowed
          ? `We deliver to you — ${distanceKm.toFixed(1)} km from our store.`
          : `Sorry, you are ${distanceKm.toFixed(1)} km away and we deliver within ${maxRadiusKm} km.`,
      },
      'Checked'
    );
  } catch (error: any) {
    return fail(error.message);
  }
}
