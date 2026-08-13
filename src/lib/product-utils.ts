import type { Product } from "@/types";

export interface ApiProduct {
  _id: string;
  name: string;
  slug?: string;
  description?: string;
  sellingPrice?: number;
  mrp?: number;
  price?: number;
  stockQty?: number;
  stock?: number;
  images?: Array<string | { url?: string }>;
  category?: string | { _id: string; name?: string; slug?: string };
  productType?: string;
  isFeatured?: boolean;
  gstPercent?: number;
  status?: string;
}

export function normalizeProduct(raw: ApiProduct): Product {
  const selling = raw.sellingPrice ?? raw.price ?? 0;
  const mrp = raw.mrp;
  const imageUrls =
    raw.images?.map((img) => (typeof img === "string" ? img : img.url || "")).filter(Boolean) ??
    [];

  return {
    _id: raw._id,
    name: raw.name,
    slug: raw.slug,
    description: raw.description,
    price: mrp && mrp > selling ? mrp : selling,
    salePrice: mrp && mrp > selling ? selling : undefined,
    stock: raw.stockQty ?? raw.stock,
    gstPercent: raw.gstPercent,
    images: imageUrls,
    category:
      typeof raw.category === "object" && raw.category?._id
        ? {
            _id: raw.category._id,
            name: raw.category.name ?? "",
            slug: raw.category.slug ?? "",
          }
        : typeof raw.category === "string"
          ? raw.category
          : undefined,
    productType: raw.productType,
    isFeatured: raw.isFeatured,
  };
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}
