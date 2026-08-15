import Link from "next/link";
import { notFound } from "next/navigation";
import { SafeImage } from "@/components/ui/SafeImage";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { BlogSidebar } from "@/components/blog/BlogSidebar";
import { BlogComments } from "@/components/blog/BlogComments";
import { getBlog, getBlogs } from "@/lib/services/cms";
import { formatDate } from "@/lib/utils";


// Reads live CMS/catalogue data from the API at request time, so it must not be prerendered at build.
export const dynamic = "force-dynamic";

interface BlogDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: BlogDetailPageProps) {
  const { slug } = await params;
  try {
    const post = await getBlog(slug);
    return { title: post.title };
  } catch {
    return { title: "Blog" };
  }
}

export default async function BlogDetailPage({ params }: BlogDetailPageProps) {
  const { slug } = await params;
  let post;
  try {
    post = await getBlog(slug);
  } catch {
    notFound();
  }

  let allPosts: Awaited<ReturnType<typeof getBlogs>> = [];
  try {
    allPosts = await getBlogs(20);
  } catch {
    allPosts = [];
  }

  const related = allPosts.filter((b) => b._id !== post._id).slice(0, 3);
  const tags = Array.from(
    new Set(allPosts.flatMap((p) => p.tags || []))
  ).slice(0, 12);
  const tagFromPost = post.tags?.[0];
  const commentCount = post.commentsCount ?? 0;

  return (
    <>
      <Breadcrumb title={post.title} />
      <section id="post-section" className="post-section blog-single-page bd-py-default">
        <div className="container">
          <div className="row g-3 g-lg-4">
            <div className="col-lg-8 col-12">
              <article className="post-items">
                <figure className="post-image">
                  <div className="featured-image">
                    <Link href={`/blog/${post.slug || post._id}`} className="bd-media-hover">
                      <SafeImage
                        src={post.featuredImage || "/assets/images/blog/img01.png"}
                        alt={post.title}
                        width={800}
                        height={450}
                      />
                      <SafeImage
                        src={post.featuredImage || "/assets/images/blog/img01.png"}
                        alt=""
                        width={800}
                        height={450}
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
                      {tagFromPost && (
                        <span className="post-tag d-flex align-items-center">
                          <i className="fa-solid fa-tag" />
                          <span>{tagFromPost}</span>
                        </span>
                      )}
                      <span className="post-author d-flex align-items-center">
                        <i className="fa-regular fa-user" />
                        <span>By {post.author || "GauGram"}</span>
                      </span>
                      <span className="post-comments d-flex align-items-center">
                        <i className="fa-regular fa-comment" />
                        <span>{commentCount} Comments</span>
                      </span>
                    </div>
                  </div>
                </figure>
                <div className="post-content">
                  <h5 className="post-title">
                    <Link href={`/blog/${post.slug || post._id}`} className="ellipsis" rel="bookmark">
                      {post.title}
                    </Link>
                  </h5>
                  {post.excerpt && <p className="text ellipsis mb-4">{post.excerpt}</p>}
                  {post.tags && post.tags.length > 0 && (
                    <div className="d-flex flex-wrap gap-2 mb-3">
                      {post.tags.map((t) => (
                        <span key={t} className="badge bg-light text-dark border">
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                  <div
                    className="blog-body"
                    dangerouslySetInnerHTML={{
                      __html: post.content?.includes("<")
                        ? post.content
                        : (post.content || "").replace(/\n/g, "<br/>"),
                    }}
                  />
                </div>
              </article>
              <BlogComments blogId={post._id} />
              {related.length > 0 && (
                <div className="related-posts mt-5">
                  <h4 className="related-posts__heading">Related Posts</h4>
                  {/* col-md-4 alone left every card full width below 768px, where the
                      280px image then covered only half of it and the rest of the
                      card was empty. Two-up from 576px keeps the art filling the
                      card at every width. */}
                  <div className="row g-3 g-lg-4">
                    {related.map((r) => (
                      <div key={r._id} className="col-sm-6 col-lg-4">
                        <Link href={`/blog/${r.slug || r._id}`} className="related-post">
                          <span className="related-post__media">
                            <SafeImage
                              src={r.featuredImage || "/assets/images/blog/img01.png"}
                              alt={r.title}
                              width={480}
                              height={320}
                            />
                          </span>
                          <span className="related-post__body">
                            {r.createdAt && (
                              <span className="related-post__date">{formatDate(r.createdAt)}</span>
                            )}
                            <span className="related-post__title">{r.title}</span>
                          </span>
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="col-lg-4 col-12">
              <BlogSidebar recentPosts={allPosts} tags={tags} categories={tags} />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
