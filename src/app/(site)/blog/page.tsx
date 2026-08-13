import Link from "next/link";
import { SafeImage } from "@/components/ui/SafeImage";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { BlogSidebar } from "@/components/blog/BlogSidebar";
import { getBlogs } from "@/lib/services/cms";
import { formatDate } from "@/lib/utils";


// Reads live CMS/catalogue data from the API at request time, so it must not be prerendered at build.
export const dynamic = "force-dynamic";

export const metadata = { title: "Blog" };

interface BlogListPageProps {
  searchParams: Promise<{ q?: string; tag?: string }>;
}

export default async function BlogListPage({ searchParams }: BlogListPageProps) {
  const { q, tag } = await searchParams;
  let posts = await getBlogs(24).catch(() => []);

  if (q) {
    const lower = q.toLowerCase();
    posts = posts.filter(
      (p) =>
        p.title.toLowerCase().includes(lower) ||
        p.excerpt?.toLowerCase().includes(lower)
    );
  }
  if (tag) {
    posts = posts.filter((p) => p.tags?.some((t) => t.toLowerCase() === tag.toLowerCase()));
  }

  const tags = Array.from(new Set(posts.flatMap((p) => p.tags || [])));

  return (
    <>
      <Breadcrumb title="Blog" />
      <section id="post-section" className="post-section bd-py-default">
        <div className="container">
          <div className="row g-4">
            <div className="col-lg-8">
              {q && (
                <p className="mb-3 text-muted">
                  Search results for: <strong>{q}</strong>
                </p>
              )}
              <div className="row gy-4">
                {posts.length === 0 ? (
                  <div className="col-12 text-center py-5">
                    <p className="text-muted">No blog posts found.</p>
                  </div>
                ) : (
                  posts.map((post) => (
                    <div key={post._id} className="col-md-6">
                      <article className="post-items h-100">
                        <figure className="post-image mb-0">
                          <div className="featured-image">
                            <Link href={`/blog/${post.slug || post._id}`} className="bd-media-hover">
                              <SafeImage
                                src={post.featuredImage || "/assets/images/blog/img01.png"}
                                alt={post.title}
                                width={370}
                                height={230}
                              />
                              <SafeImage
                                src={post.featuredImage || "/assets/images/blog/img01.png"}
                                alt=""
                                width={370}
                                height={230}
                                aria-hidden
                              />
                            </Link>
                            <div className="post-meta">
                              {post.createdAt && (
                                <span className="post-date d-flex align-items-center">
                                  <i className="fa-solid fa-calendar-days" />
                                  <span>{formatDate(post.createdAt)}</span>
                                </span>
                              )}
                              {post.tags?.[0] && (
                                <span className="post-tag d-flex align-items-center">
                                  <i className="fa-solid fa-tag" />
                                  <span>{post.tags[0]}</span>
                                </span>
                              )}
                            </div>
                          </div>
                        </figure>
                        <div className="post-content mt-3">
                          <h5>
                            <Link href={`/blog/${post.slug || post._id}`}>{post.title}</Link>
                          </h5>
                          <p className="ellipsis">{post.excerpt}</p>
                          <Link href={`/blog/${post.slug || post._id}`} className="btn btn-primary btn-sm">
                            Read More
                          </Link>
                        </div>
                      </article>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className="col-lg-4">
              <BlogSidebar recentPosts={posts} tags={tags} categories={tags} />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
