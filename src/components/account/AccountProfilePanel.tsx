"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, fetchApi } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { displayEmail, getApiErrorMessage } from "@/lib/utils";
import type { ApiResponse, User } from "@/types";
import { PasswordInput } from "@/components/ui/PasswordInput";
import styles from "./account.module.css";

export function AccountProfilePanel() {
  const { user, setUser, fetchMe } = useAuthStore();
  const [profile, setProfile] = useState({
    name: user?.name ?? "",
    email: displayEmail(user?.email),
    phone: user?.phone ?? "",
  });
  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  useEffect(() => {
    let active = true;
    fetchApi<{ user: { name?: string; email?: string; phone?: string } }>("/auth/profile")
      .then(({ user: u }) => {
        if (!active || !u) return;
        setProfile({
          name: u.name ?? "",
          email: displayEmail(u.email),
          phone: u.phone ?? "",
        });
      })
      .catch(() => {
        if (!active) return;
        setProfile((prev) => ({
          name: prev.name || user?.name || "",
          email: prev.email || displayEmail(user?.email),
          phone: prev.phone || user?.phone || "",
        }));
      });
    return () => {
      active = false;
    };
  }, [user?.name, user?.email, user?.phone]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const payload = {
        name: profile.name.trim(),
        email: profile.email.trim(),
        phone: profile.phone.trim(),
      };
      const { data } = await api.put<ApiResponse<{ user: User }>>("/auth/profile", payload);
      setUser(data.data.user);
      setProfile({
        name: data.data.user.name ?? payload.name,
        email: displayEmail(data.data.user.email),
        phone: data.data.user.phone ?? payload.phone,
      });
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
        <div className={`${styles.card} h-100`}>
          <h4 className={styles.cardTitle}>Sign-in & Profile Details</h4>
          <p className={styles.cardSub} style={{ marginBottom: 18 }}>
            You can sign in with either your phone number or your email address.
          </p>
          <form onSubmit={saveProfile} className="space-y-3">
            <div>
              <label className="form-label fw-semibold text-sm">Full Name</label>
              <input
                className="form-control"
                value={profile.name}
                onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="form-label fw-semibold text-sm">Email (optional)</label>
              <input
                className="form-control"
                type="email"
                placeholder="Not added yet"
                value={profile.email}
                onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <div>
              <label className="form-label fw-semibold text-sm">Phone Number</label>
              <input
                className="form-control"
                value={profile.phone}
                onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <button type="submit" className={styles.actionBtnPrimary} disabled={savingProfile}>
              {savingProfile ? "Saving…" : "Save Profile"}
            </button>
          </form>
        </div>
      </div>

      <div className="col-md-6">
        <div className={`${styles.card} h-100`}>
          <h4 className={styles.cardTitle}>Change Password</h4>
          <p className={styles.cardSub} style={{ marginBottom: 18 }}>
            Keep your GauGram account protected with a strong password.
          </p>
          <form onSubmit={changePassword} className="space-y-3">
            <div>
              <label className="form-label fw-semibold text-sm">Current password</label>
              <PasswordInput
                className="form-control"
                value={passwords.currentPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="form-label fw-semibold text-sm">New password</label>
              <PasswordInput
                className="form-control"
                minLength={6}
                value={passwords.newPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="form-label fw-semibold text-sm">Confirm new password</label>
              <PasswordInput
                className="form-control"
                value={passwords.confirmPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))}
                required
              />
            </div>
            <button type="submit" className={styles.actionBtnOutline} disabled={savingPass}>
              {savingPass ? "Updating…" : "Update Password"}
            </button>
          </form>
          <p className="text-sm text-muted mt-3 mb-0">
            Forgot your password? Use the{" "}
            <a href="/login" className="text-[#ff5917] text-decoration-none fw-semibold">
              login page reset flow
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
