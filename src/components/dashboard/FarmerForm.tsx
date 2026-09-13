"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { fetchApi, postApi, putApi } from "@/lib/api";
import { AvatarUploadField } from "./AvatarUploadField";
import type { AvatarField, DashboardFarmer } from "@/lib/dashboard/entities";
import { SocialLinksField } from "./SocialLinksField";
import { PasswordInput } from "@/components/ui/PasswordInput";
import type { SocialLinks } from "@/types/social";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/utils";

interface FarmerFormProps {
  farmerId?: string;
}

export function FarmerForm({ farmerId }: FarmerFormProps) {
  const isEdit = Boolean(farmerId);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    village: "",
    bankAccount: "",
    ifsc: "",
    defaultFatRate: 45,
    status: "active",
    password: "",
    avatar: undefined as AvatarField | undefined,
    socialLinks: {} as SocialLinks,
  });

  useEffect(() => {
    if (!farmerId) return;
    setLoading(true);
    fetchApi<DashboardFarmer>(`/farmers/${farmerId}`)
      .then((f) =>
        setForm({
          name: f.name,
          phone: f.phone,
          email: f.email ?? "",
          address: f.address ?? "",
          village: f.village ?? "",
          bankAccount: f.bankAccount ?? "",
          ifsc: f.ifsc ?? "",
          defaultFatRate: f.defaultFatRate ?? 45,
          status: f.status ?? "active",
          password: "",
          avatar: f.avatar,
          socialLinks: (f as DashboardFarmer & { socialLinks?: SocialLinks }).socialLinks || {},
        })
      )
      .catch(() => toast.error("Failed to load farmer"))
      .finally(() => setLoading(false));
  }, [farmerId]);

  const set = useCallback(<K extends keyof typeof form>(k: K, v: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const { password, ...rest } = form;
      const payload = {
        ...rest,
        email: form.email.trim(),
        defaultFatRate: Number(form.defaultFatRate),
        // Also sent when editing — that is the only way to give a farmer who
        // was imported without one access to their payments page.
        ...(password ? { password } : {}),
      };
      if (isEdit && farmerId) await putApi(`/farmers/${farmerId}`, payload);
      else await postApi("/farmers", payload);
      toast.success(isEdit ? "Farmer updated" : "Farmer created");
      window.location.href = farmerId ? `/dashboard/farmers/${farmerId}` : "/dashboard/farmers";
    } catch (err) {
      // A rejected save used to escape the handler entirely: the page showed no
      // error at all and the browser reported an unhandled rejection.
      toast.error(getApiErrorMessage(err));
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
        <div className="col-span-full">
          <label className="dash-label">Email (optional)</label>
          <input
            className="dash-input"
            type="email"
            value={form.email}
            onChange={(e) => set("email", e.target.value)}
            placeholder="farmer@example.com"
          />
          <p className="text-xs text-gray-500 mt-1">
            Leave blank if they don&apos;t have one — they sign in with their phone number, and can
            add or change their own email later from My Profile.
          </p>
        </div>
        <div className="col-span-full">
          <label className="dash-label">
            {isEdit ? "Set or change login password (optional)" : "Login password (optional)"}
          </label>
          <PasswordInput
            className="dash-input w-full"
            minLength={6}
            value={form.password}
            onChange={(e) => set("password", e.target.value)}
            placeholder={
              isEdit
                ? "Leave blank to keep the current password"
                : "Lets the farmer sign in with their phone number"
            }
          />
        </div>
        <div>
          <label className="dash-label">Village</label>
          <input className="dash-input" value={form.village} onChange={(e) => set("village", e.target.value)} />
        </div>
        <div>
          <label className="dash-label">Default fat rate</label>
          <input
            className="dash-input"
            type="number"
            value={form.defaultFatRate}
            onChange={(e) => set("defaultFatRate", Number(e.target.value))}
          />
        </div>
        <div className="col-span-full">
          <label className="dash-label">Address</label>
          <textarea className="dash-input" value={form.address} onChange={(e) => set("address", e.target.value)} />
        </div>
        <div>
          <label className="dash-label">Bank account</label>
          <input className="dash-input" value={form.bankAccount} onChange={(e) => set("bankAccount", e.target.value)} />
        </div>
        <div>
          <label className="dash-label">IFSC</label>
          <input className="dash-input" value={form.ifsc} onChange={(e) => set("ifsc", e.target.value)} />
        </div>
        <SocialLinksField value={form.socialLinks} onChange={(socialLinks) => setForm((f) => ({ ...f, socialLinks }))} />
        <div className="col-span-full">
          <AvatarUploadField value={form.avatar} onChange={(a) => set("avatar", a)} />
        </div>
      </div>
      <div className="flex gap-3 mt-6">
        <button type="submit" className="dash-btn-primary" disabled={saving}>
          {saving ? "Saving…" : isEdit ? "Update" : "Create farmer"}
        </button>
        <Link href="/dashboard/farmers" className="dash-btn-ghost inline-flex items-center">Cancel</Link>
      </div>
    </form>
  );
}
