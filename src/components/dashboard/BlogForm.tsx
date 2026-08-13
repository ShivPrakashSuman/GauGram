"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { fetchApi, postApi, putApi } from "@/lib/api";
import { uploadDashboardFile } from "@/lib/dashboard/api";
import type { DashboardBlog } from "@/lib/dashboard/entities";

interface BlogFormProps {
  blogId?: string;
}

export function BlogForm({ blogId }: BlogFormProps) {
  const isEdit = Boolean(blogId);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    title: "",
    slug: "",
    excerpt: "",
    content: "",
    tags: "",
    isPublished: false,
    coverImage: undefined as { url: string; fileId?: string } | undefined,
    metaTitle: "",
    metaDescription: "",
    keywords: "",
  });

  useEffect(() => {
    if (!blogId) return;
    setLoading(true);
    fetchApi<DashboardBlog>(`/blogs/${blogId}`)
      .then((b) => {
        setForm({
          title: b.title,
          slug: b.slug ?? "",
          excerpt: b.excerpt ?? "",
          content: b.content ?? "",
          tags: (b.tags ?? []).join(", "),
          isPublished: b.isPublished ?? false,
          coverImage: b.coverImage?.url ? b.coverImage as { url: string; fileId?: string } : undefined,
          metaTitle: b.seo?.metaTitle ?? "",
          metaDescription: b.seo?.metaDescription ?? "",
          keywords: (b.seo?.keywords ?? []).join(", "),
        });
      })
      .finally(() => setLoading(false));
  }, [blogId]);

  const set = useCallback(<K extends keyof typeof form>(k: K, v: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
  }, []);

  async function onCover(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await uploadDashboardFile(file, "blogs");
    set("coverImage", { url: res.url, fileId: res.fileId });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const payload = {
      title: form.title,
      slug: form.slug || undefined,
      excerpt: form.excerpt,
      content: form.content,
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
      isPublished: form.isPublished,
      publishedAt: form.isPublished ? new Date().toISOString() : undefined,
      coverImage: form.coverImage,
      seo: {
        metaTitle: form.metaTitle,
        metaDescription: form.metaDescription,
        keywords: form.keywords.split(",").map((k) => k.trim()).filter(Boolean),
      },
    };
    try {
      if (isEdit && blogId) await putApi(`/blogs/${blogId}`, payload);
      else await postApi("/blogs", payload);
      window.location.href = "/dashboard/blogs";
    } catch {
      setError("Failed to save blog");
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
          <label className="dash-label">Title *</label>
          <input className="dash-input" required value={form.title} onChange={(e) => set("title", e.target.value)} />
        </div>
        <div>
          <label className="dash-label">Slug</label>
          <input className="dash-input" value={form.slug} onChange={(e) => set("slug", e.target.value)} />
        </div>
        <div className="col-span-full">
          <label className="dash-label">Excerpt</label>
          <textarea className="dash-input" rows={2} value={form.excerpt} onChange={(e) => set("excerpt", e.target.value)} />
        </div>
        <div className="col-span-full">
          <label className="dash-label">Content</label>
          <textarea className="dash-input min-h-[200px]" value={form.content} onChange={(e) => set("content", e.target.value)} />
        </div>
        <div>
          <label className="dash-label">Tags (comma separated)</label>
          <input className="dash-input" value={form.tags} onChange={(e) => set("tags", e.target.value)} />
        </div>
        <div className="flex items-center gap-2 pt-6">
          <input id="pub" type="checkbox" checked={form.isPublished} onChange={(e) => set("isPublished", e.target.checked)} />
          <label htmlFor="pub">Published</label>
        </div>
        <div className="col-span-full">
          <label className="dash-label">Cover image</label>
          {form.coverImage?.url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={form.coverImage.url} alt="" className="dash-thumb w-32 h-20 mb-2 object-cover" />
          )}
          <input type="file" accept="image/*" onChange={onCover} />
        </div>
        <div>
          <label className="dash-label">SEO title</label>
          <input className="dash-input" value={form.metaTitle} onChange={(e) => set("metaTitle", e.target.value)} />
        </div>
        <div>
          <label className="dash-label">SEO description</label>
          <input className="dash-input" value={form.metaDescription} onChange={(e) => set("metaDescription", e.target.value)} />
        </div>
        <div className="col-span-full">
          <label className="dash-label">SEO keywords</label>
          <input className="dash-input" value={form.keywords} onChange={(e) => set("keywords", e.target.value)} />
        </div>
      </div>
      <div className="flex gap-3 mt-6">
        <button type="submit" className="dash-btn-primary" disabled={saving}>
          {saving ? "Saving…" : isEdit ? "Update blog" : "Publish blog"}
        </button>
        <Link href="/dashboard/blogs" className="dash-btn-ghost inline-flex items-center">Cancel</Link>
      </div>
    </form>
  );
}
