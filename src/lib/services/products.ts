import { fetchApi, fetchPaginatedApi } from "@/lib/api";
import { normalizeProduct, type ApiProduct } from "@/lib/product-utils";
import type { Category, Product } from "@/types";

export async function getProducts(params?: {
  featured?: boolean;
  limit?: number;
  page?: number;
  category?: string;
  productType?: string;
  type?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  minPrice?: number;
  maxPrice?: number;
}) {
  const query: Record<string, string | number | boolean> = {
    page: params?.page ?? 1,
    limit: params?.limit ?? 24,
    sortBy: params?.sortBy ?? "createdAt",
    sortOrder: params?.sortOrder ?? "desc",
  };

  if (params?.featured) query.featured = "true";
  if (params?.category) query.category = params.category;
  const type = params?.productType ?? params?.type;
  if (type) query.type = type;
  if (params?.search) query.search = params.search;

  const { items, pagination } = await fetchPaginatedApi<ApiProduct>("/products", query);
  let list = items.map(normalizeProduct);

  if (params?.minPrice !== undefined) {
    list = list.filter((p) => (p.salePrice ?? p.price) >= params.minPrice!);
  }
  if (params?.maxPrice !== undefined) {
    list = list.filter((p) => (p.salePrice ?? p.price) <= params.maxPrice!);
  }

  return { products: list, pagination };
}

export async function getProduct(id: string) {
  const raw = await fetchApi<ApiProduct>(`/products/${id}`);
  return normalizeProduct(raw);
}

export async function getCategories() {
  return fetchApi<Category[]>("/categories");
}
