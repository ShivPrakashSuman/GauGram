import { NextResponse } from 'next/server';
import {connectDB} from '@/lib/db';
import { Product } from '@/lib/models';
import { auth } from '@/lib/auth';
import { MANAGER_ROLES } from '@/lib/constants';

export async function GET(request: Request) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    // The site sends `featured`, the dashboard sends `isFeatured` — accept both.
    const featured = searchParams.get('featured') ?? searchParams.get('isFeatured');
    const type = searchParams.get('type') ?? searchParams.get('productType');
    const search = searchParams.get('search');
    const page = Math.max(1, Number(searchParams.get('page')) || 1);
    const limit = Math.min(100, Number(searchParams.get('limit')) || 24);
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') === 'asc' ? 1 : -1;

    const query: any = { isDeleted: { $ne: true }, status: { $ne: 'inactive' } };

    if (category) query.category = category;
    if (featured === 'true') query.isFeatured = true;
    if (type) query.productType = type;
    if (search) query.name = { $regex: search, $options: 'i' };

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate('category', 'name slug')
        .sort({ [sortBy]: sortOrder })
        .skip((page - 1) * limit)
        .limit(limit),
      Product.countDocuments(query),
    ]);

    return NextResponse.json({
      status: true,
      message: 'Products fetched',
      data: products,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await connectDB();
    const session = await auth.api.getSession({
      headers: request.headers
    });
    
    // Catalogue edits live on /dashboard/products, which employees cannot open.
    if (!session || !MANAGER_ROLES.includes((session.user as any).role)) {
      return NextResponse.json({ status: false, message: 'Unauthorized' }, { status: 403 });
    }

    const body = await request.json();
    body.createdBy = session.user.id;
    
    const product = await Product.create(body);
    
    return NextResponse.json({ status: true, message: 'Product created', data: product }, { status: 201 });
  } catch (error: any) {
    // A clashing SKU or barcode is the operator's mistake to fix, not a server
    // fault — surface which field collided instead of a raw E11000 dump.
    if (error?.code === 11000) {
      const field = Object.keys(error.keyPattern ?? {})[0] ?? 'value';
      return NextResponse.json({ status: false, message: `That ${field} is already in use` }, { status: 409 });
    }
    if (error?.name === 'ValidationError') {
      return NextResponse.json({ status: false, message: error.message }, { status: 400 });
    }
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}
