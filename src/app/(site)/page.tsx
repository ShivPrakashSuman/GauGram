import { HeroBanner } from "@/components/home/HeroBanner";
import { CategorySection } from "@/components/home/CategorySection";
import { BestSellingSection } from "@/components/home/BestSellingSection";
import { OfferSection } from "@/components/home/OfferSection";
import { TeamSection } from "@/components/home/TeamSection";
import { FarmersSection } from "@/components/home/FarmersSection";
import { AboutSection } from "@/components/home/AboutSection";
import { FoodMenuSection } from "@/components/home/FoodMenuSection";
import { PopularProductsSection } from "@/components/home/PopularProductsSection";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";
import { DownloadSection } from "@/components/home/DownloadSection";
import { BlogSection } from "@/components/home/BlogSection";
import { FunFactSection } from "@/components/home/FunFactSection";
import { SiteEngagementPopup } from "@/components/home/SiteEngagementPopup";
import type { Metadata } from "next";
import { LocalBusinessJsonLd } from "@/components/seo/LocalBusinessJsonLd";
import { readSettings } from "@/lib/app-settings";
import { getPublicSettings } from "@/lib/services/public-settings";
import { getProducts, getCategories } from "@/lib/services/products";
import {
  getTestimonials,
  getBlogs,
  getCmsSection,
  getHomepageSettings,
  getTeamMembers,
  getPublicFarmers,
  getPublicStats,
  getSiteStats,
  getStoreLocations,
  parseBannerSlides,
} from "@/lib/services/cms";


// Reads live CMS/catalogue data from the API at request time, so it must not be prerendered at build.
export const dynamic = "force-dynamic";

/**
 * Title, description and keywords come from Settings → SEO. They used to be
 * fields the dashboard saved and nothing read, so editing them changed nothing.
 */
export async function generateMetadata(): Promise<Metadata> {
  const s: Record<string, unknown> = await readSettings([
    "seo_title",
    "seo_description",
    "seo_keywords",
  ]).catch(() => ({}));
  const title = (s.seo_title as string) || undefined;
  const description = (s.seo_description as string) || undefined;
  const keywords = (s.seo_keywords as string)?.split(",").map((k) => k.trim()).filter(Boolean);

  return {
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
    ...(keywords?.length ? { keywords } : {}),
    openGraph: { ...(title ? { title } : {}), ...(description ? { description } : {}) },
  };
}

async function loadHomeData() {
  const [productResult, menuProducts, categories, testimonials, blogs, bannerCms, homepage, team, farmers, stats, siteStats, publicSettings, stores] =
    await Promise.all([
      getProducts({ featured: true, limit: 12 }).catch(() => ({
        products: [],
        pagination: { total: 0, page: 1, limit: 12, totalPages: 0, hasNext: false, hasPrev: false },
      })),
      getProducts({ limit: 30 }).catch(() => ({ products: [] as Awaited<ReturnType<typeof getProducts>>["products"] })),
      getCategories().catch(() => []),
      getTestimonials().catch(() => []),
      getBlogs(6).catch(() => []),
      getCmsSection("hero").catch(() =>
        getCmsSection("homepage_banners").catch(() => ({} as Record<string, unknown>))
      ),
      getHomepageSettings(),
      getTeamMembers(),
      getPublicFarmers(8),
      getPublicStats(),
      // Views and likes join the stats row, so it still reads as busy while the
      // catalogue is young.
      getSiteStats().catch(() => null),
      getPublicSettings().catch(() => ({})),
      getStoreLocations().catch(() => []),
    ]);

  const slides = parseBannerSlides((bannerCms as Record<string, unknown>) || {});
  const settings = homepage as Record<string, unknown>;

  return {
    products: productResult.products,
    menuProducts: menuProducts.products?.length ? menuProducts.products : productResult.products,
    categories: Array.isArray(categories) ? categories : [],
    testimonials: Array.isArray(testimonials) ? testimonials : [],
    blogs: Array.isArray(blogs) ? blogs : [],
    slides,
    team: Array.isArray(team) ? team : [],
    showTestimonials: settings.showTestimonials !== false,
    showTeam: settings.showTeam !== false,
    showBlog: settings.showBlog !== false,
    showFarmerHighlights: settings.showFarmerHighlights !== false,
    farmers: Array.isArray(farmers) ? farmers : [],
    stats,
    siteStats,
    publicSettings,
    store: Array.isArray(stores) ? stores[0] ?? null : null,
  };
}

export default async function HomePage() {
  const {
    products,
    menuProducts,
    categories,
    testimonials,
    blogs,
    slides,
    team,
    farmers,
    stats,
    siteStats,
    publicSettings,
    store,
    showTestimonials,
    showTeam,
    showBlog,
    showFarmerHighlights,
  } = await loadHomeData();

  return (
    <>
      <LocalBusinessJsonLd settings={publicSettings} store={store} />
      {slides.length > 0 && <HeroBanner slides={slides} />}
      {stats && <FunFactSection stats={stats} siteStats={siteStats} />}
      {categories.length > 0 && <CategorySection categories={categories} />}
      {products.length > 0 && <BestSellingSection products={products} />}
      <OfferSection />
      {farmers.length > 0 && showFarmerHighlights && <FarmersSection farmers={farmers} />}
      {showTeam && team.length > 0 && <TeamSection members={team} />}
      <AboutSection />
      {menuProducts.length > 0 && <FoodMenuSection products={menuProducts} categories={categories} />}
      {products.length > 0 && <PopularProductsSection products={products} />}
      {showTestimonials && testimonials.length > 0 && (
        <TestimonialsSection testimonials={testimonials} />
      )}
      <DownloadSection products={menuProducts} />
      {showBlog && blogs.length > 0 && <BlogSection posts={blogs} />}
      <SiteEngagementPopup />
    </>
  );
}
