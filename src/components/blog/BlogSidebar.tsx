"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { SafeImage } from "@/components/ui/SafeImage";
import { formatDate } from "@/lib/utils";
import type { BlogPost } from "@/types";

interface BlogSidebarProps {
  recentPosts: BlogPost[];
  tags?: string[];
  categories?: string[];
}

function buildArchives(posts: BlogPost[]) {
  const map = new Map<string, number>();
  posts.forEach((p) => {
    if (!p.createdAt) return;
    const d = new Date(p.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    map.set(key, (map.get(key) || 0) + 1);
  });
  return Array.from(map.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 12);
}

export function BlogSidebar({ recentPosts, tags = [], categories = [] }: BlogSidebarProps) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const archives = useMemo(() => buildArchives(recentPosts), [recentPosts]);
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).getDay();

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    if (q.trim()) router.push(`/blog?q=${encodeURIComponent(q.trim())}`);
  }

  return (
    <div className="sidebar blog-sidebar-widgets">
      <aside className="widget widget_block widget_search mb-4">
        <form role="search" className="wp-block-search" onSubmit={onSearch}>
          <h3 className="widget-title">Search</h3>
          <div className="wp-block-search__inside-wrapper d-flex gap-2">
            <input
              className="wp-block-search__input form-control"
              type="search"
              placeholder="Search posts…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              <i className="fa fa-search" />
            </button>
          </div>
        </form>
      </aside>

      {categories.length > 0 && (
        <aside className="widget mb-4">
          <h3 className="widget-title">Categories</h3>
          <ul className="menu list-unstyled">
            {categories.map((c) => (
              <li key={c} className="menu-item border-bottom py-2">
                <Link href={`/blog?tag=${encodeURIComponent(c)}`}>{c}</Link>
              </li>
            ))}
          </ul>
        </aside>
      )}

      {tags.length > 0 && (
        <aside className="widget mb-4">
          <h3 className="widget-title">Tags</h3>
          <div className="d-flex flex-wrap gap-2">
            {tags.map((t) => (
              <Link
                key={t}
                href={`/blog?tag=${encodeURIComponent(t)}`}
                className="badge bg-light text-dark border px-3 py-2"
              >
                {t}
              </Link>
            ))}
          </div>
        </aside>
      )}

      {archives.length > 0 && (
        <aside className="widget mb-4">
          <h3 className="widget-title">Archives</h3>
          <ul className="list-unstyled">
            {archives.map(([month, count]) => (
              <li key={month} className="py-1">
                <Link href={`/blog?month=${month}`}>
                  {month} <span className="text-muted">({count})</span>
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      )}

      <aside className="widget mb-4">
        <h3 className="widget-title">Calendar</h3>
        <div className="blog-mini-calendar text-center small">
          <div className="fw-bold mb-2">
            {now.toLocaleString("en", { month: "long", year: "numeric" })}
          </div>
          <div className="d-grid" style={{ gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
            {Array.from({ length: firstDay }).map((_, i) => (
              <span key={`e-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => (
              <span key={i} className="py-1">
                {i + 1}
              </span>
            ))}
          </div>
        </div>
      </aside>

      <aside className="widget mb-4">
        <h3 className="widget-title">Recent Posts</h3>
        <ul className="list-unstyled">
          {recentPosts.slice(0, 5).map((p) => (
            <li key={p._id} className="mb-3 d-flex gap-3 align-items-start">
              <SafeImage
                src={p.featuredImage || "/assets/images/blog/img01.png"}
                alt=""
                width={70}
                height={55}
                className="rounded flex-shrink-0"
              />
              <div>
                <Link href={`/blog/${p.slug || p._id}`} className="fw-semibold small d-block">
                  {p.title}
                </Link>
                {p.createdAt && <small className="text-muted">{formatDate(p.createdAt)}</small>}
              </div>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
