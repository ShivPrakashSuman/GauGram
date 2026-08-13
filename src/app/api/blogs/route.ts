import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Blog, BlogComment } from '@/lib/models';
import { requireUser } from '@/lib/api-crud';
import { MANAGER_ROLES } from '@/lib/constants';

export async function GET(request: Request) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const limit = Number(searchParams.get('limit')) || 6;
    const page = Number(searchParams.get('page')) || 1;
    const search = searchParams.get('search');

    const query: any = { isPublished: true };
    if (search) query.title = { $regex: search, $options: 'i' };

    const [blogs, total] = await Promise.all([
      Blog.find(query)
        .populate('author', 'name')
        .sort({ publishedAt: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Blog.countDocuments(query),
    ]);

    const counts = await BlogComment.aggregate([
      { $match: { blog: { $in: blogs.map((b: any) => b._id) }, isApproved: { $ne: false } } },
      { $group: { _id: '$blog', count: { $sum: 1 } } },
    ]);
    const countByBlog = new Map(counts.map((c: any) => [String(c._id), c.count]));

    const data = blogs.map((b: any) => ({ ...b, commentsCount: countByBlog.get(String(b._id)) ?? 0 }));

    return NextResponse.json({
      status: true,
      message: 'Blogs fetched',
      data,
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
    const { user, res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const body = await request.json();
    if (!body.title) {
      return NextResponse.json({ status: false, message: 'Title is required' }, { status: 400 });
    }

    // Slugs are the public URL key, so derive one when the editor leaves it blank.
    const slug =
      body.slug?.trim() ||
      body.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

    const blog = await Blog.create({
      ...body,
      slug,
      author: body.author || user!.id,
      publishedAt: body.isPublished ? body.publishedAt || new Date() : undefined,
      createdBy: user!.id,
    });

    return NextResponse.json({ status: true, message: 'Blog created', data: blog }, { status: 201 });
  } catch (error: any) {
    if (error?.code === 11000) {
      return NextResponse.json({ status: false, message: 'That slug is already in use' }, { status: 409 });
    }
    return NextResponse.json({ status: false, message: error.message }, { status: 400 });
  }
}
