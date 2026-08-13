"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { fetchApi, postApi, putApi } from "@/lib/api";
import { AvatarUploadField } from "./AvatarUploadField";
import type { AvatarField, DashboardCustomer } from "@/lib/dashboard/entities";
import { SocialLinksField } from "./SocialLinksField";
import { PasswordInput } from "@/components/ui/PasswordInput";
import type { SocialLinks } from "@/types/social";

interface CustomerFormProps {
  customerId?: string;
}

export function CustomerForm({ customerId }: CustomerFormProps) {
  const isEdit = Boolean(customerId);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    gst: "",
    status: "active",
    password: "",
    avatar: undefined as AvatarField | undefined,
    socialLinks: {} as SocialLinks,
  });

  useEffect(() => {
    if (!customerId) return;
    setLoading(true);
    fetchApi<DashboardCustomer>(`/customers/${customerId}`)
      .then((c) =>
        setForm({
          name: c.name,
          phone: c.phone,
          email: c.email ?? "",
          address: c.address ?? "",
          city: c.city ?? "",
          gst: c.gst ?? "",
          status: c.status ?? "active",
          password: "",
          avatar: c.avatar,
          socialLinks: (c as DashboardCustomer & { socialLinks?: SocialLinks }).socialLinks || {},
        })
      )
      .finally(() => setLoading(false));
  }, [customerId]);

  const set = useCallback(<K extends keyof typeof form>(k: K, v: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const { password, ...rest } = form;
      const payload = { ...rest, ...(password && !isEdit ? { password } : {}) };
      if (isEdit && customerId) await putApi(`/customers/${customerId}`, payload);
      else await postApi("/customers", payload);
      window.location.href = customerId ? `/dashboard/customers/${customerId}` : "/dashboard/customers";
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="dash-skeleton h-64 rounded-lg" />;

  return (
    <form onSubmit={onSubmit} className="dash-card max-w-2xl">
      <div className="dash-form-grid cols-2">
        <div>
          <label className="dash-label">Name *</label>
          <input className="dash-input" required value={form.name} onChange={(e) => set("name", e.target.value)} />
        </div>
        <div>
          <label className="dash-label">Phone *</label>
          <input className="dash-input" required value={form.phone} onChange={(e) => set("phone", e.target.value)} />
        </div>
        <div>
          <label className="dash-label">Email</label>
          <input className="dash-input" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
        </div>
        {!isEdit && (
          <div className="col-span-full">
            <label className="dash-label">Login password (optional)</label>
            <PasswordInput
              className="dash-input w-full"
              minLength={6}
              value={form.password}
              onChange={(e) => set("password", e.target.value)}
            />
          </div>
        )}
        <div>
          <label className="dash-label">City</label>
          <input className="dash-input" value={form.city} onChange={(e) => set("city", e.target.value)} />
        </div>
        <div className="col-span-full">
          <label className="dash-label">Address</label>
          <textarea className="dash-input" value={form.address} onChange={(e) => set("address", e.target.value)} />
        </div>
        <div>
          <label className="dash-label">GST</label>
          <input className="dash-input" value={form.gst} onChange={(e) => set("gst", e.target.value)} />
        </div>
        <div>
          <label className="dash-label">Status</label>
          <select className="dash-input" value={form.status} onChange={(e) => set("status", e.target.value)}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <SocialLinksField value={form.socialLinks} onChange={(socialLinks) => setForm((f) => ({ ...f, socialLinks }))} />
        <div className="col-span-full">
          <AvatarUploadField value={form.avatar} onChange={(a) => set("avatar", a)} />
        </div>
      </div>
      <div className="flex gap-3 mt-6">
        <button type="submit" className="dash-btn-primary" disabled={saving}>
          {saving ? "Saving…" : isEdit ? "Update" : "Create customer"}
        </button>
        <Link href="/dashboard/customers" className="dash-btn-ghost inline-flex items-center">Cancel</Link>
      </div>
    </form>
  );
}
