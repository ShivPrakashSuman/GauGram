import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Blog, BlogComment } from '@/lib/models';

async function resolveBlogId(idOrSlug: string) {
  const or: any[] = [{ slug: idOrSlug }];
  if (mongoose.isValidObjectId(idOrSlug)) or.push({ _id: idOrSlug });
  const blog = await Blog.findOne({ $or: or }, { _id: 1 }).lean();
  return (blog as { _id?: unknown } | null)?._id ?? null;
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { id } = await params;
    const blogId = await resolveBlogId(id);
    if (!blogId) return NextResponse.json({ status: true, message: 'No comments', data: [] });

    const comments = await BlogComment.find({ blog: blogId, isApproved: { $ne: false } })
      .sort({ createdAt: 1 })
      .lean();

    return NextResponse.json({ status: true, message: 'Comments fetched', data: comments });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { id } = await params;
    const blogId = await resolveBlogId(id);
    if (!blogId) return NextResponse.json({ status: false, message: 'Blog not found' }, { status: 404 });

    const body = await request.json();
    const name = String(body.name ?? '').trim();
    const message = String(body.message ?? '').trim();
    if (!name || !message) {
      return NextResponse.json({ status: false, message: 'Name and message are required' }, { status: 400 });
    }

    const comment = await BlogComment.create({
      blog: blogId,
      name,
      email: body.email || undefined,
      message,
      parent: body.parent && mongoose.isValidObjectId(body.parent) ? body.parent : null,
    });

    return NextResponse.json({ status: true, message: 'Comment added', data: comment }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}
