import { Product } from '@/lib/models';

export interface CartLine {
  productId: string;
  qty: number;
}

/**
 * Prices a cart from the catalogue rather than trusting the client.
 * Returns line snapshots in the shape `orders.items[]` stores, so a later price
 * change never rewrites a past sale.
 *
 * `checkStock` refuses the sale when the counter is trying to hand over more
 * than there is. Stock used to be checked only in the browser, so a second till
 * — or anyone posting straight to the API — could drive it negative.
 */
export async function priceCart(
  lines: CartLine[],
  discount = 0,
  options: { checkStock?: boolean } = {}
) {
  if (!Array.isArray(lines) || lines.length === 0) throw new Error('Cart is empty');

  const ids = lines.map((l) => l.productId);
  const products = await Product.find({ _id: { $in: ids }, isDeleted: { $ne: true } }).lean();
  const byId = new Map(products.map((p: any) => [String(p._id), p]));

  let subtotal = 0;
  let gstAmount = 0;
  const items = [];
  const wanted = new Map<string, number>();

  for (const line of lines) {
    const product: any = byId.get(String(line.productId));
    if (!product) throw new Error(`Product not found: ${line.productId}`);

    // Dairy sells in halves and quarters, so a quantity is a decimal — it used
    // to be floored to a whole unit, and half a litre was charged as one.
    const qty = Number(line.qty);
    if (!Number.isFinite(qty) || qty <= 0) throw new Error(`Enter a quantity for ${product.name}`);

    const rate = Number(product.sellingPrice) || 0;
    const amount = round2(rate * qty);
    const gst = round2((amount * (Number(product.gstPercent) || 0)) / 100);

    subtotal = round2(subtotal + amount);
    gstAmount = round2(gstAmount + gst);
    wanted.set(String(product._id), round2((wanted.get(String(product._id)) ?? 0) + qty));

    items.push({
      product: product._id,
      name: product.name,
      sku: product.sku,
      qty,
      unit: product.unit,
      rate,
      gstPercent: product.gstPercent || 0,
      amount,
    });
  }

  if (options.checkStock) {
    for (const [productId, qty] of wanted) {
      const product: any = byId.get(productId);
      const stock = Number(product.stockQty) || 0;
      if (qty > stock) {
        throw new Error(
          `Only ${stock} ${product.unit ?? ''} left of ${product.name} — you are selling ${qty}`.trim()
        );
      }
    }
  }

  const total = Math.max(0, round2(subtotal + gstAmount - (Number(discount) || 0)));
  return { items, subtotal, gstAmount, total };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Stock moves only once an order is actually recorded. */
export async function decrementStock(items: { product: unknown; qty: number }[]) {
  await Promise.all(
    items.map((i) =>
      Product.updateOne({ _id: i.product }, { $inc: { stockQty: -Math.abs(i.qty) } })
    )
  );
}

export function makeOrderNumber(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;
}
