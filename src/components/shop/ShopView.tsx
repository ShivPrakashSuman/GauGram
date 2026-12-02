"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ProductCard } from "@/components/products/ProductCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { api } from "@/lib/api";
import { normalizeProduct, type ApiProduct } from "@/lib/product-utils";
import type { Category, Product } from "@/types";

export function ShopView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterOpen, setFilterOpen] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });

  const category = searchParams.get("category") || "";
  const type = searchParams.get("type") || "";
  const search = searchParams.get("search") || "";
  const sortBy = searchParams.get("sortBy") || "createdAt";
  const sortOrder = (searchParams.get("sortOrder") || "desc") as "asc" | "desc";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const page = Number(searchParams.get("page") || "1");

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, val]) => {
        if (val === null || val === "") params.delete(key);
        else params.set(key, val);
      });
      router.push(`/shop?${params.toString()}`);
    },
    [router, searchParams]
  );

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = {
        page,
        limit: 12,
        sortBy,
        sortOrder,
      };
      if (category) {
        const cat = categories.find((c) => c.slug === category || c._id === category);
        if (cat) params.category = cat._id;
      }
      if (type) params.type = type;
      if (search) params.search = search;
      // Price range must be filtered server-side, otherwise filtering a single
      // fetched page client-side leaves short/empty pages and wrong page counts.
      if (minPrice) params.minPrice = minPrice;
      if (maxPrice) params.maxPrice = maxPrice;

      const { data } = await api.get<{
        status: boolean;
        data: ApiProduct[];
        pagination?: typeof pagination & { hasNext: boolean; hasPrev: boolean };
      }>("/products", { params });

      const list = (data.data ?? []).map(normalizeProduct);
      setProducts(list);
      if (data.pagination) {
        setPagination({
          page: data.pagination.page,
          totalPages: data.pagination.totalPages,
          total: data.pagination.total,
        });
      }
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [page, category, type, search, sortBy, sortOrder, minPrice, maxPrice, categories]);

  useEffect(() => {
    api
      .get<{ data: Category[] }>("/categories")
      .then((res) => setCategories(res.data.data ?? []))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const sidebar = (
    <aside className={`shop-sidebar ${filterOpen ? "open" : ""}`}>
      <div className="widget mb-4">
        <h5 className="widget_title">Search</h5>
        <input
          className="form-control"
          placeholder="Search products..."
          defaultValue={search}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              updateParams({ search: (e.target as HTMLInputElement).value, page: "1" });
            }
          }}
        />
      </div>
      <div className="widget mb-4 categories">
        <h5 className="widget_title">Categories</h5>
        <ul className="menu list-unstyled">
          <li>
            <button
              type="button"
              className={`btn btn-link p-0 ${!category ? "text-primary" : ""}`}
              onClick={() => updateParams({ category: null, page: "1" })}
            >
              All
            </button>
          </li>
          {categories.map((c) => (
            <li key={c._id}>
              <button
                type="button"
                className={`btn btn-link p-0 ${category === c.slug ? "text-primary" : ""}`}
                onClick={() => updateParams({ category: c.slug, page: "1" })}
              >
                {c.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="widget mb-4">
        <h5 className="widget_title">Product Type</h5>
        {["dairy", "bakery", "both"].map((t) => (
          <button
            key={t}
            type="button"
            className={`btn btn-sm me-1 mb-1 ${type === t ? "btn-primary" : "btn-outline-primary"}`}
            onClick={() => updateParams({ type: type === t ? null : t, page: "1" })}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="widget mb-4">
        <h5 className="widget_title">Price Range</h5>
        <div className="d-flex gap-2">
          <input
            type="number"
            className="form-control form-control-sm"
            placeholder="Min"
            defaultValue={minPrice}
            id="price-min"
          />
          <input
            type="number"
            className="form-control form-control-sm"
            placeholder="Max"
            defaultValue={maxPrice}
            id="price-max"
          />
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm mt-2 w-100"
          onClick={() => {
            const minEl = document.getElementById("price-min") as HTMLInputElement;
            const maxEl = document.getElementById("price-max") as HTMLInputElement;
            updateParams({
              minPrice: minEl.value || null,
              maxPrice: maxEl.value || null,
              page: "1",
            });
          }}
        >
          Apply
        </button>
      </div>
      <div className="widget">
        <h5 className="widget_title">Sort By</h5>
        <select
          className="form-select"
          value={`${sortBy}-${sortOrder}`}
          onChange={(e) => {
            const [sb, so] = e.target.value.split("-");
            updateParams({ sortBy: sb, sortOrder: so, page: "1" });
          }}
        >
          <option value="createdAt-desc">Newest</option>
          <option value="sellingPrice-asc">Price: Low to High</option>
          <option value="sellingPrice-desc">Price: High to Low</option>
          <option value="name-asc">Name A-Z</option>
        </select>
      </div>
    </aside>
  );

  return (
    <section className="best-food-section bd-py-default shop-page">
      <div className="container">
        <SectionHeading subTitle="Our Products" title="Fresh From Our Store" accentWords={2} className="mb-5" />
        <div className="d-lg-none mb-3">
          <button
            type="button"
            className="btn btn-primary w-100"
            onClick={() => setFilterOpen(!filterOpen)}
          >
            <i className="fa-solid fa-filter me-2" />
            Filters
          </button>
        </div>
        <div className="row">
          <div className="col-lg-3 col-md-4">{sidebar}</div>
          <div className="col-lg-9 col-md-8">
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-primary" role="status" />
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-5">
                <p>No products found.</p>
              </div>
            ) : (
              <>
                <div className="row">
                  {products.map((p) => (
                    <div key={p._id} className="col-lg-4 col-sm-6 col-12 mb-4">
                      <ProductCard product={p} variant="grid" />
                    </div>
                  ))}
                </div>
                {pagination.totalPages > 1 && (
                  <div className="d-flex justify-content-center gap-2 mt-4">
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      disabled={page <= 1}
                      onClick={() => updateParams({ page: String(page - 1) })}
                    >
                      Previous
                    </button>
                    <span className="align-self-center">
                      Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      disabled={page >= pagination.totalPages}
                      onClick={() => updateParams({ page: String(page + 1) })}
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      {filterOpen && (
        <button
          type="button"
          className="shop-sidebar-overlay d-lg-none"
          onClick={() => setFilterOpen(false)}
          aria-label="Close filters"
        />
      )}
    </section>
  );
}
