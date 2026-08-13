"use client";

import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { getApiErrorMessage } from "@/lib/utils";
import type { ApiResponse, User } from "@/types";
import { PasswordInput } from "@/components/ui/PasswordInput";

export function AccountProfilePanel() {
  const { user, setUser, fetchMe } = useAuthStore();
  const [profile, setProfile] = useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
    address: "",
  });
  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put<ApiResponse<{ user: User }>>("/auth/profile", profile);
      setUser(data.data.user);
      toast.success("Profile updated");
      await fetchMe();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }
    setSavingPass(true);
    try {
      await api.post("/auth/change-password", {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      toast.success("Password changed");
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSavingPass(false);
    }
  }

  return (
    <div className="row gy-4">
      <div className="col-md-6">
        <div className="p-4 border rounded">
          <h4 className="mb-3">Profile</h4>
          <form onSubmit={saveProfile} className="space-y-3">
            <div>
              <label className="form-label">Name</label>
              <input
                className="form-control"
                value={profile.name}
                onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="form-label">Email</label>
              <input
                className="form-control"
                type="email"
                value={profile.email}
                onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <div>
              <label className="form-label">Phone</label>
              <input
                className="form-control"
                value={profile.phone}
                onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              {savingProfile ? "Saving…" : "Save profile"}
            </button>
          </form>
        </div>
      </div>
      <div className="col-md-6">
        <div className="p-4 border rounded">
          <h4 className="mb-3">Change password</h4>
          <form onSubmit={changePassword} className="space-y-3">
            <div>
              <label className="form-label">Current password</label>
              <PasswordInput
                className="form-control"
                value={passwords.currentPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="form-label">New password</label>
              <PasswordInput
                className="form-control"
                minLength={6}
                value={passwords.newPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="form-label">Confirm new password</label>
              <PasswordInput
                className="form-control"
                value={passwords.confirmPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))}
                required
              />
            </div>
            <button type="submit" className="btn btn-outline-primary" disabled={savingPass}>
              {savingPass ? "Updating…" : "Update password"}
            </button>
          </form>
          <p className="text-sm mt-3">
            <a href="/login">Forgot password?</a> Use login page reset flow.
          </p>
        </div>
      </div>
    </div>
  );
}
