import type { MetadataRoute } from "next";
import { connectDB } from "@/lib/db";
import { Blog, Category, Product } from "@/lib/models";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

const STATIC_PAGES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[0]["changeFrequency"] }[] = [
  { path: "", priority: 1, changeFrequency: "daily" },
  { path: "/shop", priority: 0.9, changeFrequency: "daily" },
  { path: "/about", priority: 0.7, changeFrequency: "monthly" },
  { path: "/blog", priority: 0.7, changeFrequency: "weekly" },
  { path: "/contact", priority: 0.6, changeFrequency: "monthly" },
  { path: "/store-locator", priority: 0.6, changeFrequency: "monthly" },
  { path: "/faq", priority: 0.5, changeFrequency: "monthly" },
  { path: "/track-order", priority: 0.4, changeFrequency: "monthly" },
  { path: "/terms", priority: 0.2, changeFrequency: "yearly" },
  { path: "/privacy-policy", priority: 0.2, changeFrequency: "yearly" },
  { path: "/refund-policy", priority: 0.2, changeFrequency: "yearly" },
  { path: "/returns", priority: 0.2, changeFrequency: "yearly" },
  { path: "/cookies", priority: 0.2, changeFrequency: "yearly" },
];

/**
 * Search engines had no map of this site at all. Products and posts are listed
 * from the database so a new item is discoverable without anyone editing a file.
 * Cart, checkout, account and dashboard are deliberately absent — they are
 * private or per-session and have nothing to index.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = STATIC_PAGES.map((p) => ({
    url: `${SITE_URL}${p.path}`,
    lastModified: new Date(),
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));

  try {
    await connectDB();
    const [products, blogs, categories] = await Promise.all([
      Product.find({ isDeleted: { $ne: true }, status: { $ne: "inactive" } })
        .select("_id updatedAt")
        .lean(),
      Blog.find({ isPublished: true }).select("slug updatedAt").lean(),
      Category.find({ isActive: { $ne: false } }).select("slug updatedAt").lean(),
    ]);

    for (const p of products as { _id: unknown; updatedAt?: Date }[]) {
      entries.push({
        url: `${SITE_URL}/shop/${String(p._id)}`,
        lastModified: p.updatedAt ?? new Date(),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
    for (const b of blogs as { slug?: string; updatedAt?: Date }[]) {
      if (!b.slug) continue;
      entries.push({
        url: `${SITE_URL}/blog/${b.slug}`,
        lastModified: b.updatedAt ?? new Date(),
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
    for (const c of categories as { slug?: string }[]) {
      if (!c.slug) continue;
      entries.push({
        url: `${SITE_URL}/shop?category=${c.slug}`,
        changeFrequency: "weekly",
        priority: 0.5,
      });
    }
  } catch {
    // A database hiccup should still leave a valid sitemap of the static pages.
  }

  return entries;
}
