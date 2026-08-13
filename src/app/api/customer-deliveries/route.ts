import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Customer, CustomerDelivery, Product } from '@/lib/models';
import { MANAGER_ROLES } from '@/lib/constants';
import {
  buildListQuery, paginationOf, ok, fail, requireUser,
} from '@/lib/api-crud';
import { monthKeyOf } from '@/lib/customer-ledger';

export async function GET(request: Request) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { page, limit, sort, filter } = buildListQuery(request, {
      filterFields: ['customer', 'monthKey'],
      defaultSort: 'deliveryDate',
    });

    const [items, total] = await Promise.all([
      CustomerDelivery.find(filter)
        .populate('customer', 'name phone')
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      CustomerDelivery.countDocuments(filter),
    ]);

    return ok(items, 'Fetched', { pagination: paginationOf(total, page, limit) });
  } catch (error: any) {
    return fail(error.message);
  }
}

/**
 * Records what a customer took today. Lines may name a product from the
 * catalogue (rate filled in automatically) or be typed freehand, because a
 * counter entry is often just "2 litres milk" without picking a SKU.
 */
export async function POST(request: Request) {
  try {
    const { user, res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const body = await request.json();
    if (!body.customer || !mongoose.isValidObjectId(body.customer)) {
      return fail('Select a customer', 400);
    }
    const customer = await Customer.findById(body.customer).select('_id').lean();
    if (!customer) return fail('Customer not found', 404);

    const rawLines = Array.isArray(body.items) ? body.items : [];
    if (!rawLines.length) return fail('Add at least one item', 400);

    const productIds = rawLines.map((l: any) => l.product).filter((p: any) => mongoose.isValidObjectId(p));
    const products = productIds.length
      ? await Product.find({ _id: { $in: productIds } }).select('name sellingPrice unit').lean()
      : [];
    const byId = new Map(products.map((p: any) => [String(p._id), p]));

    const items = rawLines.map((line: any) => {
      const product: any = line.product ? byId.get(String(line.product)) : null;
      const name = String(line.name ?? product?.name ?? '').trim();
      const qty = Number(line.qty);
      const rate = Number(line.rate ?? product?.sellingPrice ?? 0);
      if (!name) throw new Error('Every line needs an item name');
      if (!Number.isFinite(qty) || qty <= 0) throw new Error(`Enter a quantity for ${name}`);
      if (!Number.isFinite(rate) || rate < 0) throw new Error(`Enter a rate for ${name}`);
      return {
        product: product?._id,
        name,
        qty,
        unit: line.unit || product?.unit || 'LTR',
        rate,
        amount: Math.round(qty * rate * 100) / 100,
      };
    });

    const totalAmount = Math.round(items.reduce((s: number, i: any) => s + i.amount, 0) * 100) / 100;
    const deliveryDate = body.deliveryDate ? new Date(body.deliveryDate) : new Date();

    const entry = await CustomerDelivery.create({
      customer: body.customer,
      items,
      totalAmount,
      deliveryDate,
      monthKey: monthKeyOf(deliveryDate),
      notes: body.notes,
      createdBy: user!.id,
    });

    return NextResponse.json({ status: true, message: 'Entry added', data: entry }, { status: 201 });
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
