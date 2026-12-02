"use client";

import Link from "next/link";
import { TemplateCarousel } from "@/components/ui/TemplateCarousel";
import { SafeImage } from "@/components/ui/SafeImage";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { formatDate } from "@/lib/utils";
import type { BlogPost } from "@/types";

interface BlogSectionProps {
  posts: BlogPost[];
}

export function BlogSection({ posts }: BlogSectionProps) {
  if (!posts.length) return null;

  return (
    <section id="post-section" className="post-section bd-py-default">
      <div className="container">
        <SectionHeading
          subTitle="Our Blog"
          title="Food Blogs"
          description="Latest news, recipes, and tips from GauGram Dairy & Bakery"
          accentWords={1}
        />
        <div className="card-wrap mt-3 mt-md-4 mt-lg-5">
          <TemplateCarousel
            className="post-carousel owl-carousel owl-theme"
            slidesPerView={1}
            breakpoints={{
              768: { slidesPerView: 2 },
              1200: { slidesPerView: 3 },
            }}
          >
            {posts.map((post) => {
              const dateStr = post.createdAt || post.publishedAt;
              return (
                <article key={post._id} className="post-items">
                  <figure className="post-image">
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
                        {dateStr && (
                          <span className="post-date d-flex align-items-center">
                            <i className="fa-solid fa-calendar-days" />
                            <span>{formatDate(dateStr)}</span>
                          </span>
                        )}
                        {post.tags?.[0] && (
                          <span className="post-tag d-flex align-items-center">
                            <i className="fa-solid fa-tag" />
                            <span>{post.tags[0]}</span>
                          </span>
                        )}
                        <span className="post-author d-flex align-items-center">
                          <i className="fa-regular fa-user" />
                          <span>By {post.author || "GauGram"}</span>
                        </span>
                      </div>
                    </div>
                  </figure>
                  <div className="post-content">
                    <h5 className="post-title">
                      <Link href={`/blog/${post.slug || post._id}`} className="ellipsis">
                        {post.title}
                      </Link>
                    </h5>
                    <p className="text ellipsis mb-4">{post.excerpt || "Read more on our blog."}</p>
                    <Link href={`/blog/${post.slug || post._id}`} className="btn btn-primary more-link">
                      Read More →
                    </Link>
                  </div>
                </article>
              );
            })}
          </TemplateCarousel>
        </div>
      </div>
    </section>
  );
}
