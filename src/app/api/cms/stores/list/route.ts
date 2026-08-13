import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { StoreLocation } from '@/lib/models';

export async function GET() {
  try {
    await connectDB();
    const stores = await StoreLocation.find({
      isActive: { $ne: false },
      isDeleted: { $ne: true },
    })
      .sort({ isPrimary: -1, name: 1 })
      .lean();

    // The store schema stores lat/lng; the site reads latitude/longitude.
    const data = stores.map((s: any) => ({
      _id: String(s._id),
      name: s.name,
      address: [s.address, s.city, s.state, s.pincode].filter(Boolean).join(', '),
      phone: s.phone,
      email: s.email,
      latitude: s.lat,
      longitude: s.lng,
      openingHours: s.openingHours,
      isActive: s.isActive,
    }));

    return NextResponse.json({ status: true, message: 'Stores fetched', data });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}
