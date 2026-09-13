"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { postApi } from "@/lib/api";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/utils";

export default function ResetPasswordPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token ?? "";
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      await postApi(`/auth/reset-password/${token}`, { password, confirmPassword });
      toast.success("Password reset successful. Please sign in.");
      router.replace("/login");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Reset link is invalid or expired"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell min-h-screen flex items-center justify-center p-4">
      <div className="auth-card w-full max-w-md rounded-lg p-8">
        <div className="text-center mb-6">
          <Link href="/" className="logo auth-logo">
            <img src="/assets/images/logo-sm.webp" className="dark-logo" alt="GauGram" width={220} />
            <img src="/assets/images/white-logo-sm.webp" className="white-logo" alt="GauGram" width={220} />
          </Link>
          <h5 className="text-2xl font-bold">Reset Password</h5>
          <p className="text-gray-500 text-sm mt-1">Choose a new password for your account.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">New password</label>
            <PasswordInput
              className="form-control w-full"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Confirm new password</label>
            <PasswordInput
              className="form-control w-full"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>
          <button type="submit" className="btn btn-primary w-100" disabled={loading || !token}>
            {loading ? "Resetting..." : "Reset password"}
          </button>
        </form>
        <p className="text-center text-sm mt-4">
          <Link href="/login">← Back to Sign In</Link>
        </p>
      </div>
    </div>
  );
}
