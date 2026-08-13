import { Product } from '@/lib/models';

export interface CartLine {
  productId: string;
  qty: number;
}

/**
 * Prices a cart from the catalogue rather than trusting the client.
 * Returns line snapshots in the shape `orders.items[]` stores, so a later price
 * change never rewrites a past sale.
 */
export async function priceCart(lines: CartLine[], discount = 0) {
  if (!Array.isArray(lines) || lines.length === 0) throw new Error('Cart is empty');

  const ids = lines.map((l) => l.productId);
  const products = await Product.find({ _id: { $in: ids }, isDeleted: { $ne: true } }).lean();
  const byId = new Map(products.map((p: any) => [String(p._id), p]));

  let subtotal = 0;
  let gstAmount = 0;
  const items = [];

  for (const line of lines) {
    const product: any = byId.get(String(line.productId));
    if (!product) throw new Error(`Product not found: ${line.productId}`);

    const qty = Math.max(1, Number(line.qty) || 1);
    const rate = Number(product.sellingPrice) || 0;
    const amount = rate * qty;
    const gst = (amount * (Number(product.gstPercent) || 0)) / 100;

    subtotal += amount;
    gstAmount += gst;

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

  const total = Math.max(0, subtotal + gstAmount - (Number(discount) || 0));
  return { items, subtotal, gstAmount, total };
}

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
