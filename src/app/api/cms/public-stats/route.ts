import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Customer, Farmer, Order, Product, StoreLocation, User } from '@/lib/models';

export async function GET() {
  try {
    await connectDB();
    const [customers, franchises, products, farmers, orders, stores] = await Promise.all([
      Customer.countDocuments({ status: { $ne: 'inactive' } }),
      User.countDocuments({ role: 'franchise' }),
      Product.countDocuments({ isDeleted: { $ne: true }, status: { $ne: 'inactive' } }),
      Farmer.countDocuments({ isDeleted: { $ne: true }, status: 'active' }),
      Order.countDocuments({ isDeleted: { $ne: true } }),
      StoreLocation.countDocuments({ isDeleted: { $ne: true }, isActive: { $ne: false } }),
    ]);

    return NextResponse.json({
      status: true,
      message: 'Public stats fetched',
      data: { customers, franchises, products, farmers, orders, stores },
    });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}
