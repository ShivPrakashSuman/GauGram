"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/utils";

export default function ForgotPasswordPage() {
  const [loginId, setLoginId] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [devLink, setDevLink] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId }),
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.message || "Failed to send reset link");

      setSent(true);
      setDevLink(data.data?.resetLink ?? null);
    } catch (err: any) {
      toast.error(getApiErrorMessage(err, "Something went wrong"));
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
          <h5 className="text-2xl font-bold">Forgot Password</h5>
          <p className="text-gray-500 text-sm mt-1">
            Enter your registered email or phone to get a reset link.
          </p>
        </div>

        {sent ? (
          <div className="space-y-4 text-center">
            <p className="text-sm text-gray-700">
              If an account exists for <strong>{loginId}</strong>, a password reset
              link has been sent to its email. The link is valid for 15 minutes.
            </p>
            {devLink && (
              <div className="text-left text-xs bg-gray-100 rounded p-3 break-all">
                <p className="font-medium mb-1">Dev reset link:</p>
                <Link href={devLink.replace(/^https?:\/\/[^/]+/, "")} className="text-primary underline">
                  {devLink}
                </Link>
              </div>
            )}
            <Link href="/login" className="btn btn-primary w-100 inline-block">
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Email or Phone</label>
              <input
                className="form-control w-full"
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary w-100" disabled={loading}>
              {loading ? "Sending..." : "Send reset link"}
            </button>
          </form>
        )}

        <p className="text-center text-sm mt-4">
          <Link href="/login">← Back to Sign In</Link>
        </p>
      </div>
    </div>
  );
}
