import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Blog, BlogComment } from '@/lib/models';
import { requireUser, ok, fail } from '@/lib/api-crud';
import { MANAGER_ROLES } from '@/lib/constants';

// The site links posts by slug but the dashboard fetches by _id, so accept both.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { id } = await params;

    const or: any[] = [{ slug: id }];
    if (mongoose.isValidObjectId(id)) or.push({ _id: id });

    // Staff need to open drafts from the editor; the public only sees published.
    const { user } = await requireUser(request, []).then((r) => (r.res ? { user: null } : r));
    const staff = ['super_admin', 'admin', 'employee'].includes(user?.role ?? '');
    const filter: any = { $or: or };
    if (!staff) filter.isPublished = true;

    const blog = await Blog.findOne(filter).populate('author', 'name').lean();

    if (!blog) {
      return NextResponse.json({ status: false, message: 'Blog not found' }, { status: 404 });
    }

    const commentsCount = await BlogComment.countDocuments({
      blog: (blog as any)._id,
      isApproved: { $ne: false },
    });

    return NextResponse.json({
      status: true,
      message: 'Blog fetched',
      data: { ...blog, commentsCount },
    });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}

async function save(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Blog not found', 404);

    const body = await request.json();
    if (body.isPublished && !body.publishedAt) body.publishedAt = new Date();

    const blog = await Blog.findByIdAndUpdate(id, body, { new: true, runValidators: true });
    return blog ? ok(blog, 'Blog updated') : fail('Blog not found', 404);
  } catch (error: any) {
    if (error?.code === 11000) return fail('That slug is already in use', 409);
    return fail(error.message, 400);
  }
}

export const PUT = save;
export const PATCH = save;

export async function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) return fail('Blog not found', 404);

    const blog = await Blog.findByIdAndDelete(id);
    if (!blog) return fail('Blog not found', 404);

    // Comments would otherwise linger pointing at a post that no longer exists.
    await BlogComment.deleteMany({ blog: id });
    return ok({ _id: id }, 'Blog deleted');
  } catch (error: any) {
    return fail(error.message);
  }
}
