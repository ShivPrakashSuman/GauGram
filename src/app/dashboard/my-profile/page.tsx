"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { useAuthStore } from "@/stores/auth-store";
import { fetchApi, putApi } from "@/lib/api";
import { formatDate, formatPrice, getApiErrorMessage } from "@/lib/utils";

interface EmployeeMe {
  employeeCode?: string;
  department?: string;
  designation?: string;
  salary?: number;
  joinDate?: string;
  status?: string;
  user?: { name?: string; email?: string; phone?: string };
}
interface FarmerMe {
  farmerCode?: string;
  name?: string;
  phone?: string;
  village?: string;
  defaultFatRate?: number;
  totalMilkCollected?: number;
  totalPaid?: number;
  balance?: number;
  status?: string;
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="dash-card">
      <p className="text-gray-400 text-xs">{label}</p>
      <p className="text-lg font-semibold">{value ?? "—"}</p>
    </div>
  );
}

/**
 * Sign-in details, editable by their owner.
 *
 * An admin registers a farmer or an employee with a phone number and often no
 * email, so this is where the person adds one themselves — after which either
 * the phone number or the email signs them in.
 */
function LoginDetailsCard() {
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchApi<{ user: { name?: string; email?: string; phone?: string } }>("/auth/profile")
      .then(({ user }) =>
        setForm({ name: user.name ?? "", email: user.email ?? "", phone: user.phone ?? "" })
      )
      .catch(() => toast.error("Could not load your sign-in details"))
      .finally(() => setLoading(false));
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const email = form.email.trim();
      await putApi("/auth/profile", { name: form.name.trim(), email, phone: form.phone.trim() });
      toast.success(email ? "Saved — you can now sign in with this email too" : "Saved");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="dash-skeleton h-48 rounded-lg" />;

  return (
    <form onSubmit={onSubmit} className="dash-card max-w-2xl">
      <h3 className="font-semibold mb-1">Sign-in details</h3>
      <p className="text-xs text-gray-500 mb-4">
        You can sign in with either your phone number or your email address. An email is optional —
        add one here if your admin did not, and leave it blank if you don&apos;t have one.
      </p>
      <div className="dash-form-grid cols-2">
        <div>
          <label className="dash-label">Name</label>
          <input
            className="dash-input"
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
        </div>
        <div>
          <label className="dash-label">Phone</label>
          <input
            className="dash-input"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
          />
        </div>
        <div className="col-span-full">
          <label className="dash-label">Email</label>
          <input
            className="dash-input"
            type="email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            placeholder="Not added yet"
          />
        </div>
      </div>
      <button type="submit" className="dash-btn-primary mt-4" disabled={saving}>
        {saving ? "Saving…" : "Save"}
      </button>
    </form>
  );
}

export default function MyProfilePage() {
  const user = useAuthStore((s) => s.user);
  const role = user?.role;
  const [emp, setEmp] = useState<EmployeeMe | null>(null);
  const [farmer, setFarmer] = useState<FarmerMe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!role) return;
    (async () => {
      setLoading(true);
      setError(false);
      try {
        if (role === "employee") setEmp(await fetchApi<EmployeeMe>("/employees/me"));
        else if (role === "farmer") setFarmer(await fetchApi<FarmerMe>("/farmers/me"));
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    })();
  }, [role]);

  return (
    <DashboardShell title="My Profile">
      {/* Editable regardless of which profile row exists behind the account —
          someone whose farmer/employee record is still missing must not be
          locked out of adding their own email. */}
      <div className="mb-6">
        <LoginDetailsCard />
      </div>
      {loading ? (
        <p className="text-gray-400">Loading…</p>
      ) : error ? (
        <p className="text-gray-400">
          Your detailed profile isn&apos;t available yet. Please contact your admin.
        </p>
      ) : role === "employee" && emp ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <Field label="Name" value={emp.user?.name} />
            <Field label="Email" value={emp.user?.email} />
            <Field label="Phone" value={emp.user?.phone} />
            <Field label="Employee code" value={emp.employeeCode} />
            <Field label="Designation" value={emp.designation} />
            <Field label="Department" value={<span className="capitalize">{emp.department}</span>} />
            <Field label="Salary" value={emp.salary != null ? formatPrice(emp.salary) : "—"} />
            <Field label="Join date" value={emp.joinDate ? formatDate(emp.joinDate) : "—"} />
            <Field label="Status" value={<span className="capitalize">{emp.status}</span>} />
          </div>
          <p className="text-gray-500 text-sm">
            Want to buy something from the shop? Visit the storefront — your personal
            purchases show under <a href="/dashboard/my-purchases" className="text-[#ff5917]">My Purchases</a>.
          </p>
        </div>
      ) : role === "farmer" && farmer ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <Field label="Name" value={farmer.name} />
          <Field label="Phone" value={farmer.phone} />
          <Field label="Farmer code" value={farmer.farmerCode} />
          <Field label="Village" value={farmer.village} />
          <Field label="Default FAT rate" value={farmer.defaultFatRate} />
          <Field label="Status" value={<span className="capitalize">{farmer.status}</span>} />
          <Field label="Total milk given (L)" value={(farmer.totalMilkCollected ?? 0).toFixed(1)} />
          <Field label="Total paid" value={formatPrice(farmer.totalPaid ?? 0)} />
          <Field
            label="Outstanding balance"
            value={<span className="text-green-400">{formatPrice(farmer.balance ?? 0)}</span>}
          />
        </div>
      ) : (
        <p className="text-gray-400">Profile view is not available for your role.</p>
      )}
    </DashboardShell>
  );
}
