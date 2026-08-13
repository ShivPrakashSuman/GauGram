"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { fetchPaginatedApi } from "@/lib/api";
import { normalizeProduct, type ApiProduct } from "@/lib/product-utils";
import type { Category } from "@/types";
import { SafeImage } from "@/components/ui/SafeImage";
import { formatPrice } from "@/lib/utils";

const RECENT_KEY = "gaugram-recent-search";

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

export function SearchModal({ open, onClose }: SearchModalProps) {
  const [q, setQ] = useState("");
  const [products, setProducts] = useState<ReturnType<typeof normalizeProduct>[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    try {
      setRecent(JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"));
    } catch {
      setRecent([]);
    }
    inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const runSearch = useCallback(async (term: string) => {
    if (!term.trim()) {
      setProducts([]);
      setCategories([]);
      return;
    }
    setLoading(true);
    try {
      const [prodRes, cats] = await Promise.all([
        fetchPaginatedApi<ApiProduct>("/products", { search: term, limit: 8 }),
        import("@/lib/api").then((m) => m.fetchApi<Category[]>("/categories")),
      ]);
      setProducts(prodRes.items.map(normalizeProduct));
      const lower = term.toLowerCase();
      setCategories(
        (Array.isArray(cats) ? cats : []).filter((c) =>
          c.name.toLowerCase().includes(lower)
        ).slice(0, 5)
      );
    } catch {
      setProducts([]);
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => runSearch(q), 300);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [q, open, runSearch]);

  function saveRecent(term: string) {
    const next = [term, ...recent.filter((r) => r !== term)].slice(0, 5);
    setRecent(next);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  }

  if (!open) return null;

  return (
    <div className="search-modal-overlay" onClick={onClose} role="presentation">
      <div
        className="search-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Search"
      >
        <div className="search-modal-header">
          <input
            ref={inputRef}
            type="search"
            className="form-control form-control-lg"
            placeholder="Search products or categories…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <button type="button" className="btn-close" onClick={onClose} aria-label="Close" />
        </div>
        <div className="search-modal-body">
          {loading && <p className="text-muted small">Searching…</p>}
          {!q.trim() && recent.length > 0 && (
            <div className="mb-3">
              <p className="small text-muted mb-2">Recent searches</p>
              <div className="d-flex flex-wrap gap-2">
                {recent.map((r) => (
                  <button
                    key={r}
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => setQ(r)}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}
          {categories.length > 0 && (
            <>
              <p className="fw-semibold mb-2">Categories</p>
              <ul className="list-unstyled mb-3">
                {categories.map((c) => (
                  <li key={c._id}>
                    <Link
                      href={`/shop?category=${c.slug}`}
                      onClick={() => {
                        saveRecent(q);
                        onClose();
                      }}
                    >
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          {products.length > 0 && (
            <>
              <p className="fw-semibold mb-2">Products</p>
              <ul className="list-unstyled search-results">
                {products.map((p) => (
                  <li key={p._id} className="search-result-item">
                    <Link
                      href={`/shop/${p._id}`}
                      className="d-flex align-items-center gap-3"
                      onClick={() => {
                        saveRecent(q);
                        onClose();
                      }}
                    >
                      <SafeImage
                        src={p.images?.[0] || "/assets/images/food-items/item1_1.png"}
                        alt=""
                        width={56}
                        height={56}
                      />
                      <span>
                        <span className="d-block fw-medium">{p.name}</span>
                        <span className="text-primary small">
                          {formatPrice(p.salePrice ?? p.price)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          {q.trim() && !loading && !products.length && !categories.length && (
            <p className="text-muted">No results for &quot;{q}&quot;</p>
          )}
        </div>
      </div>
    </div>
  );
}
