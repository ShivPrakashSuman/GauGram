"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { fetchApi, postApi, putApi } from "@/lib/api";
import { AvatarUploadField } from "./AvatarUploadField";
import type { AvatarField, DashboardEmployee } from "@/lib/dashboard/entities";
import { SocialLinksField } from "./SocialLinksField";
import type { SocialLinks } from "@/types/social";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/utils";

interface EmployeeFormProps {
  employeeId?: string;
}

export function EmployeeForm({ employeeId }: EmployeeFormProps) {
  const isEdit = Boolean(employeeId);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    department: "dairy",
    designation: "",
    salary: 0,
    joinDate: "",
    status: "active",
    isTeamMember: false,
    teamSortOrder: 0,
    avatar: undefined as AvatarField | undefined,
    socialLinks: {} as SocialLinks,
  });

  useEffect(() => {
    if (!employeeId) return;
    setLoading(true);
    fetchApi<DashboardEmployee>(`/employees/${employeeId}`)
      .then((e) =>
        setForm((f) => ({
          ...f,
          name: typeof e.user === "object" && e.user?.name ? e.user.name : "",
          email: typeof e.user === "object" && e.user?.email ? e.user.email : "",
          phone: "",
          password: "",
          department: e.department ?? "dairy",
          designation: e.designation ?? "",
          salary: e.salary ?? 0,
          joinDate: e.joinDate ? e.joinDate.slice(0, 10) : "",
          status: e.status ?? "active",
          isTeamMember: e.isTeamMember ?? false,
          teamSortOrder: e.teamSortOrder ?? 0,
          avatar: e.avatar,
          socialLinks: (e as DashboardEmployee & { socialLinks?: SocialLinks }).socialLinks || {},
        }))
      )
      .catch(() => toast.error("Failed to load employee"))
      .finally(() => setLoading(false));
  }, [employeeId]);

  const set = useCallback(<K extends keyof typeof form>(k: K, v: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
  }, []);

  function buildPayload() {
    const base = {
      department: form.department,
      designation: form.designation || undefined,
      salary: Number.isFinite(Number(form.salary)) ? Number(form.salary) : 0,
      teamSortOrder: Number(form.teamSortOrder) || 0,
      joinDate: form.joinDate || undefined,
      status: form.status,
      isTeamMember: form.isTeamMember,
      ...(form.avatar?.url ? { avatar: { url: form.avatar.url, fileId: form.avatar.fileId } } : {}),
      socialLinks: form.socialLinks,
    };
    if (isEdit) return base;
    return {
      ...base,
      name: form.name.trim(),
      email: form.email.trim() || undefined,
      phone: form.phone.trim(),
      password: form.password,
    };
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isEdit && (!form.name.trim() || !form.phone.trim() || !form.password)) {
      toast.error("Name, phone, and password are required");
      return;
    }
    setSaving(true);
    try {
      const payload = buildPayload();
      if (isEdit && employeeId) await putApi(`/employees/${employeeId}`, payload);
      else await postApi("/employees", payload);
      toast.success(isEdit ? "Employee updated" : "Employee created");
      window.location.href = "/dashboard/employees";
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="dash-skeleton h-64 rounded-lg" />;

  return (
    <form onSubmit={onSubmit} className="dash-card max-w-2xl">
      <div className="dash-form-grid cols-2">
        {!isEdit && (
          <>
            <div className="col-span-full">
              <label className="dash-label">Full name *</label>
              <input className="dash-input" required value={form.name} onChange={(e) => set("name", e.target.value)} />
            </div>
            <div>
              <label className="dash-label">Email</label>
              <input className="dash-input" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
            </div>
            <div>
              <label className="dash-label">Phone *</label>
              <input className="dash-input" required value={form.phone} onChange={(e) => set("phone", e.target.value)} />
            </div>
            <div className="col-span-full">
              <label className="dash-label">Password *</label>
              <PasswordInput
                className="dash-input w-full"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => set("password", e.target.value)}
              />
              <p className="text-xs text-gray-500 mt-1">Login credentials are emailed when SMTP is configured.</p>
            </div>
          </>
        )}
        <div>
          <label className="dash-label">Department</label>
          <select className="dash-input" value={form.department} onChange={(e) => set("department", e.target.value)}>
            <option value="dairy">Dairy</option>
            <option value="bakery">Bakery</option>
            <option value="delivery">Delivery</option>
            <option value="admin">Admin</option>
            <option value="sales">Sales</option>
          </select>
        </div>
        <div>
          <label className="dash-label">Designation</label>
          <input className="dash-input" value={form.designation} onChange={(e) => set("designation", e.target.value)} />
        </div>
        <div>
          <label className="dash-label">Salary (₹)</label>
          <input className="dash-input" type="number" min={0} value={form.salary} onChange={(e) => set("salary", Number(e.target.value))} />
        </div>
        <div>
          <label className="dash-label">Join date</label>
          <input className="dash-input" type="date" value={form.joinDate} onChange={(e) => set("joinDate", e.target.value)} />
        </div>
        <div>
          <label className="dash-label">Team sort order</label>
          <input className="dash-input" type="number" value={form.teamSortOrder} onChange={(e) => set("teamSortOrder", Number(e.target.value))} />
        </div>
        <div className="flex items-center gap-2 pt-6">
          <input id="team" type="checkbox" checked={form.isTeamMember} onChange={(e) => set("isTeamMember", e.target.checked)} />
          <label htmlFor="team">Show on website team section</label>
        </div>
        <SocialLinksField value={form.socialLinks} onChange={(socialLinks) => setForm((f) => ({ ...f, socialLinks }))} />
        <div className="col-span-full">
          <AvatarUploadField value={form.avatar} onChange={(a) => set("avatar", a)}/>
        </div>
      </div>
      <div className="flex gap-3 mt-6">
        <button type="submit" className="dash-btn-primary" disabled={saving}>
          {saving ? "Saving…" : isEdit ? "Update" : "Create employee"}
        </button>
        <Link href="/dashboard/employees" className="dash-btn-ghost inline-flex items-center">Cancel</Link>
      </div>
    </form>
  );
}
