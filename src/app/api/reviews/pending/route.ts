import { connectDB } from '@/lib/db';
import { ok, fail, getUser } from '@/lib/api-crud';
import { reviewableItems } from '@/lib/reviews';

/**
 * What the signed-in customer may rate right now — every product from their
 * delivered orders, each carrying the review they already left when there is
 * one. `?orderId=` narrows it to a single order for the order detail page.
 */
export async function GET(request: Request) {
  try {
    const user = await getUser(request);
    if (!user) return fail('Not signed in', 401);
    await connectDB();

    const orderId = new URL(request.url).searchParams.get('orderId') || undefined;
    return ok(await reviewableItems(user.id, orderId), 'Fetched');
  } catch (error: any) {
    return fail(error.message);
  }
}
