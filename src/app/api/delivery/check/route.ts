import { connectDB } from '@/lib/db';
import { ok, fail } from '@/lib/api-crud';
import { deliveryQuote } from '@/lib/delivery-quote';

// Public: checkout asks this before the customer has an account.
export async function GET(request: Request) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const lat = Number(searchParams.get('lat'));
    const lng = Number(searchParams.get('lng'));
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return fail('lat and lng are required', 400);

    // Distance is measured from the main store in Settings plus any extra
    // StoreLocation branches — the same helper the order route charges from.
    const quote = await deliveryQuote(lat, lng);
    if (!quote.configured) return fail('No store location is configured yet', 503);

    const km = quote.distanceKm ?? 0;
    return ok(
      {
        allowed: quote.allowed,
        eligible: quote.allowed,
        distanceKm: km,
        maxRadiusKm: quote.maxRadiusKm,
        deliveryFee: quote.deliveryFee,
        deliveryChargeEnabled: quote.deliveryChargeEnabled,
        minimumOrder: quote.minimumOrder,
        message: quote.allowed
          ? `We deliver to you — ${km.toFixed(1)} km from our store.`
          : `Sorry, you are ${km.toFixed(1)} km away and we deliver within ${quote.maxRadiusKm} km.`,
      },
      'Checked'
    );
  } catch (error: any) {
    return fail(error.message);
  }
}
