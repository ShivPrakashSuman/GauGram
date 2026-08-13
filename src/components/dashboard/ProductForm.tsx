"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { fetchApi, fetchPaginatedApi, postApi, putApi } from "@/lib/api";
import { uploadDashboardFile } from "@/lib/dashboard/api";
import type { DashboardCategory, DashboardProduct } from "@/lib/dashboard/types";

const UNITS = ["PCS", "KG", "LTR", "BOX", "MTR"] as const;
const GST = [0, 5, 12, 18, 28] as const;

interface ProductFormProps {
  productId?: string;
}

export function ProductForm({ productId }: ProductFormProps) {
  const isEdit = Boolean(productId);
  const [categories, setCategories] = useState<DashboardCategory[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    category: "",
    productType: "bakery",
    description: "",
    sellingPrice: 0,
    mrp: 0,
    costPrice: 0,
    stockQty: 0,
    discountPercent: 0,
    gstPercent: 0,
    status: "active",
    isFeatured: false,
    unit: "PCS",
    hsnCode: "",
    lowStockAlert: 5,
    images: [] as Array<{ url: string; fileId?: string }>,
  });

  useEffect(() => {
    fetchPaginatedApi<DashboardCategory>("/categories", { limit: 100 })
      .then((res) => setCategories(res.items))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    if (!productId) return;
    setLoading(true);
    fetchApi<DashboardProduct>(`/products/${productId}`)
      .then((p) => {
        const catId =
          typeof p.category === "object" && p.category?._id
            ? p.category._id
            : typeof p.category === "string"
              ? p.category
              : "";
        setForm({
          name: p.name ?? "",
          category: catId,
          productType: p.productType ?? "bakery",
          description: p.description ?? "",
          sellingPrice: p.sellingPrice ?? 0,
          mrp: p.mrp ?? 0,
          costPrice: p.costPrice ?? 0,
          stockQty: p.stockQty ?? 0,
          discountPercent: p.discountPercent ?? 0,
          gstPercent: p.gstPercent ?? 0,
          status: p.status ?? "active",
          isFeatured: p.isFeatured ?? false,
          unit: p.unit ?? "PCS",
          hsnCode: p.hsnCode ?? "",
          lowStockAlert: p.lowStockAlert ?? 5,
          images: p.images ?? [],
        });
      })
      .catch(() => setError("Failed to load product"))
      .finally(() => setLoading(false));
  }, [productId]);

  const set = useCallback(
    <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
      setForm((f) => ({ ...f, [key]: value }));
    },
    []
  );

  async function onImagePick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files?.length) return;
    setUploading(true);
    try {
      const uploaded: Array<{ url: string; fileId?: string }> = [];
      for (const file of Array.from(files)) {
        const res = await uploadDashboardFile(file, "products");
        uploaded.push({ url: res.url, fileId: res.fileId });
      }
      set("images", [...form.images, ...uploaded]);
    } catch {
      setError("Image upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const payload = {
      ...form,
      sellingPrice: Number(form.sellingPrice),
      mrp: Number(form.mrp) || undefined,
      costPrice: Number(form.costPrice) || undefined,
      stockQty: Number(form.stockQty),
      discountPercent: Number(form.discountPercent),
      gstPercent: Number(form.gstPercent),
      lowStockAlert: Number(form.lowStockAlert),
      category: form.category || undefined,
    };
    try {
      if (isEdit && productId) {
        await putApi(`/products/${productId}`, payload);
      } else {
        await postApi("/products", payload);
      }
      window.location.href = "/dashboard/products";
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "response" in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : "Save failed";
      setError(msg ?? "Save failed");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="dash-skeleton h-96 rounded-lg" />;

  return (
    <form onSubmit={onSubmit} className="dash-card max-w-4xl">
      {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

      <div className="dash-form-grid cols-2">
        <div>
          <label className="dash-label">Product name *</label>
          <input
            className="dash-input"
            required
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
          />
        </div>
        <div>
          <label className="dash-label">Category</label>
          <select
            className="dash-input"
            value={form.category}
            onChange={(e) => set("category", e.target.value)}
          >
            <option value="">— Select —</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="dash-label">Product type</label>
          <select
            className="dash-input"
            value={form.productType}
            onChange={(e) => set("productType", e.target.value)}
          >
            <option value="dairy">Dairy</option>
            <option value="bakery">Bakery</option>
            <option value="both">Both</option>
          </select>
        </div>
        <div>
          <label className="dash-label">Unit</label>
          <select className="dash-input" value={form.unit} onChange={(e) => set("unit", e.target.value)}>
            {UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="dash-label">Selling price (₹) *</label>
          <input
            className="dash-input"
            type="number"
            min={0}
            required
            value={form.sellingPrice}
            onChange={(e) => set("sellingPrice", Number(e.target.value))}
          />
        </div>
        <div>
          <label className="dash-label">MRP (₹)</label>
          <input
            className="dash-input"
            type="number"
            min={0}
            value={form.mrp}
            onChange={(e) => set("mrp", Number(e.target.value))}
          />
        </div>
        <div>
          <label className="dash-label">Cost price (₹)</label>
          <input
            className="dash-input"
            type="number"
            min={0}
            value={form.costPrice}
            onChange={(e) => set("costPrice", Number(e.target.value))}
          />
        </div>
        <div>
          <label className="dash-label">Stock quantity</label>
          <input
            className="dash-input"
            type="number"
            min={0}
            value={form.stockQty}
            onChange={(e) => set("stockQty", Number(e.target.value))}
          />
        </div>
        <div>
          <label className="dash-label">Discount %</label>
          <input
            className="dash-input"
            type="number"
            min={0}
            max={100}
            value={form.discountPercent}
            onChange={(e) => set("discountPercent", Number(e.target.value))}
          />
        </div>
        <div>
          <label className="dash-label">GST %</label>
          <select
            className="dash-input"
            value={form.gstPercent}
            onChange={(e) => set("gstPercent", Number(e.target.value))}
          >
            {GST.map((g) => (
              <option key={g} value={g}>
                {g}%
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="dash-label">HSN code</label>
          <input
            className="dash-input"
            value={form.hsnCode}
            onChange={(e) => set("hsnCode", e.target.value)}
          />
        </div>
        <div>
          <label className="dash-label">Low stock alert</label>
          <input
            className="dash-input"
            type="number"
            min={0}
            value={form.lowStockAlert}
            onChange={(e) => set("lowStockAlert", Number(e.target.value))}
          />
        </div>
        <div>
          <label className="dash-label">Status</label>
          <select className="dash-input" value={form.status} onChange={(e) => set("status", e.target.value)}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <div className="flex items-center gap-2 pt-6">
          <input
            id="featured"
            type="checkbox"
            checked={form.isFeatured}
            onChange={(e) => set("isFeatured", e.target.checked)}
          />
          <label htmlFor="featured" className="text-sm text-gray-300">
            Featured product
          </label>
        </div>
      </div>

      <div className="mt-4">
        <label className="dash-label">Description</label>
        <textarea
          className="dash-input min-h-[100px]"
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
        />
      </div>

      <div className="mt-4">
        <label className="dash-label">Images</label>
        <div className="flex flex-wrap gap-2 mb-2">
          {form.images.map((img, i) => (
            <div key={img.url} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt="" className="dash-thumb w-20 h-20" />
              <button
                type="button"
                className="absolute -top-1 -right-1 bg-red-600 text-white text-xs rounded-full w-5 h-5"
                onClick={() => set("images", form.images.filter((_, j) => j !== i))}
              >
                ×
              </button>
            </div>
          ))}
        </div>
        <input type="file" accept="image/*" multiple onChange={onImagePick} disabled={uploading} />
        {uploading && <p className="text-xs text-gray-400 mt-1">Uploading…</p>}
      </div>

      <div className="flex gap-3 mt-6">
        <button type="submit" className="dash-btn-primary" disabled={saving}>
          {saving ? "Saving…" : isEdit ? "Update product" : "Create product"}
        </button>
        <Link href="/dashboard/products" className="dash-btn-ghost inline-flex items-center">
          Cancel
        </Link>
      </div>
    </form>
  );
}
