import { fetchApi, postApi } from "@/lib/api";
import type { BannerSlide, BlogPost, CmsSection, Testimonial } from "@/types";
import type { SocialLinks } from "@/types/social";

export interface StoreLocation {
  _id: string;
  name: string;
  address?: string;
  phone?: string;
  email?: string;
  latitude?: number;
  longitude?: number;
  openingHours?: string;
  isActive?: boolean;
}

export async function getCmsSection(section: string) {
  return fetchApi<Record<string, unknown>>(`/cms/${section}`);
}

export async function getAllCms() {
  return fetchApi<CmsSection[]>("/cms");
}

export function normalizeTestimonial(raw: Record<string, unknown>): Testimonial {
  const avatar = raw.avatar as { url?: string } | undefined;
  return {
    _id: String(raw._id ?? ""),
    name: String(raw.name ?? ""),
    role: raw.role ? String(raw.role) : undefined,
    content: String(raw.content ?? ""),
    rating: Number(raw.rating) || 5,
    image: avatar?.url || (raw.image ? String(raw.image) : undefined),
  };
}

export async function getTestimonials() {
  const data = await fetchApi<Record<string, unknown>[]>("/cms/testimonials/list");
  return (Array.isArray(data) ? data : []).map(normalizeTestimonial);
}

export async function getStoreLocations() {
  return fetchApi<StoreLocation[]>("/cms/stores/list");
}

export function normalizeBlog(raw: Record<string, unknown>): BlogPost {
  const cover = raw.coverImage as { url?: string } | undefined;
  return {
    _id: String(raw._id ?? ""),
    title: String(raw.title ?? ""),
    slug: String(raw.slug ?? raw._id ?? ""),
    excerpt: raw.excerpt ? String(raw.excerpt) : undefined,
    content: raw.content ? String(raw.content) : undefined,
    featuredImage:
      cover?.url || (raw.featuredImage ? String(raw.featuredImage) : undefined),
    author:
      typeof raw.author === "object" && raw.author && "name" in raw.author
        ? String((raw.author as { name?: string }).name)
        : undefined,
    tags: Array.isArray(raw.tags) ? (raw.tags as string[]).map(String) : undefined,
    commentsCount: Number((raw as { commentsCount?: number }).commentsCount) || 0,
    publishedAt: raw.publishedAt ? String(raw.publishedAt) : undefined,
    createdAt: raw.createdAt ? String(raw.createdAt) : undefined,
    isPublished: Boolean(raw.isPublished),
  };
}

export async function getBlogs(limit = 6) {
  const data = await fetchApi<Record<string, unknown>[]>("/blogs", { limit });
  return (Array.isArray(data) ? data : []).map(normalizeBlog);
}

export async function getBlog(slugOrId: string) {
  const raw = await fetchApi<Record<string, unknown>>(`/blogs/${slugOrId}`);
  return normalizeBlog(raw);
}

export interface PublicFarmer {
  _id: string;
  name: string;
  village?: string;
  avatar?: { url?: string };
  socialLinks?: SocialLinks;
}

export async function getPublicFarmers(limit = 8) {
  try {
    return await fetchApi<PublicFarmer[]>("/farmers/public", { limit });
  } catch {
    return [];
  }
}

export interface PublicStats {
  customers: number;
  franchises: number;
  products: number;
  farmers: number;
  orders: number;
  stores: number;
}

export async function getPublicStats(): Promise<PublicStats | null> {
  try {
    return await fetchApi<PublicStats>("/cms/public-stats");
  } catch {
    return null;
  }
}

export interface SiteStats {
  views: number;
  likes: number;
}

export async function getSiteStats(): Promise<SiteStats> {
  try {
    return await fetchApi<SiteStats>("/cms/site-stats");
  } catch {
    return { views: 0, likes: 0 };
  }
}

export async function addSiteView(): Promise<SiteStats> {
  return postApi<SiteStats>("/cms/site-view", {});
}

export async function addSiteLike(): Promise<SiteStats> {
  return postApi<SiteStats>("/cms/site-like", {});
}

export interface HomepageOffer {
  subtitle?: string;
  title?: string;
  description?: string;
  buttonText?: string;
  buttonLink?: string;
  backgroundImage?: string;
  productImage?: string;
  shapeImage?: string;
  enabled?: boolean;
}

export function parseHomepageOffers(data: Record<string, unknown>): HomepageOffer[] {
  const offers = data?.offers as HomepageOffer[] | undefined;
  if (!Array.isArray(offers)) return [];
  return offers.filter((o) => o.enabled !== false && (o.title || o.subtitle));
}

export interface BannerSlideCms extends BannerSlide {
  enabled?: boolean;
}

export function parseBannerSlides(data: Record<string, unknown>): BannerSlide[] {
  const slides = data?.slides as BannerSlideCms[] | undefined;
  if (!Array.isArray(slides)) return [];
  return slides
    .filter((s) => s.enabled !== false && (s.title || s.image))
    .map(({ enabled: _e, ...slide }) => slide);
}

export async function getHomepageSettings() {
  try {
    return await fetchApi<Record<string, unknown>>("/cms/homepage");
  } catch {
    return {};
  }
}

export interface TeamMemberApi {
  _id: string;
  designation?: string;
  avatar?: { url?: string };
  user?: { name?: string; avatar?: string };
  socialLinks?: SocialLinks;
}

export async function getTeamMembers() {
  try {
    return await fetchApi<TeamMemberApi[]>("/team");
  } catch {
    return [];
  }
}

export interface HomepageAbout {
  subtitle?: string;
  title?: string;
  description?: string;
  buttonText?: string;
  buttonLink?: string;
}

export function parseHomepageAbout(data: Record<string, unknown>): HomepageAbout {
  const about = data?.about;
  return about && typeof about === "object" ? (about as HomepageAbout) : {};
}

export interface AppDownload {
  enabled?: boolean;
  badge?: string;
  title?: string;
  description?: string;
  playStoreUrl?: string;
  appStoreUrl?: string;
}

export function parseAppDownload(data: Record<string, unknown>): AppDownload {
  const app = data?.appDownload;
  return app && typeof app === "object" ? (app as AppDownload) : {};
}
