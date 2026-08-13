import { NextResponse } from 'next/server';
import {connectDB} from '@/lib/db';
import { Product } from '@/lib/models';
import { auth } from '@/lib/auth';
import { MANAGER_ROLES } from '@/lib/constants';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { id } = await params;
    const product = await Product.findOne({ _id: id, isDeleted: { $ne: true } }).populate('category', 'name slug');
    if (!product) return NextResponse.json({ status: false, message: 'Product not found' }, { status: 404 });
    return NextResponse.json({ status: true, message: 'Product fetched', data: product });
  } catch (error: any) {
    if (error?.code === 11000) {
      const field = Object.keys(error.keyPattern ?? {})[0] ?? 'value';
      return NextResponse.json({ status: false, message: `That ${field} is already in use` }, { status: 409 });
    }
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const session = await auth.api.getSession({ headers: request.headers });
    // Catalogue edits live on /dashboard/products, which employees cannot open.
    if (!session || !MANAGER_ROLES.includes((session.user as any).role)) {
      return NextResponse.json({ status: false, message: 'Unauthorized' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    
    const product = await Product.findOneAndUpdate(
      { _id: id, isDeleted: { $ne: true } },
      body,
      { new: true, runValidators: true }
    );
    
    if (!product) return NextResponse.json({ status: false, message: 'Product not found' }, { status: 404 });
    return NextResponse.json({ status: true, message: 'Product updated', data: product });
  } catch (error: any) {
    if (error?.code === 11000) {
      const field = Object.keys(error.keyPattern ?? {})[0] ?? 'value';
      return NextResponse.json({ status: false, message: `That ${field} is already in use` }, { status: 409 });
    }
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const session = await auth.api.getSession({ headers: request.headers });
    // Catalogue edits live on /dashboard/products, which employees cannot open.
    if (!session || !MANAGER_ROLES.includes((session.user as any).role)) {
      return NextResponse.json({ status: false, message: 'Unauthorized' }, { status: 403 });
    }

    const { id } = await params;
    
    const product = await Product.findOneAndUpdate(
      { _id: id },
      { isDeleted: true },
      { new: true }
    );
    
    if (!product) return NextResponse.json({ status: false, message: 'Product not found' }, { status: 404 });
    return NextResponse.json({ status: true, message: 'Product deleted' });
  } catch (error: any) {
    if (error?.code === 11000) {
      const field = Object.keys(error.keyPattern ?? {})[0] ?? 'value';
      return NextResponse.json({ status: false, message: `That ${field} is already in use` }, { status: 409 });
    }
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}
