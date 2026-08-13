"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, Suspense } from "react";
import { toast } from "sonner";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { signIn } from "@/lib/auth-client";
import { postApi } from "@/lib/api";

export function isStaffRole(role?: string) {
  return ["super_admin", "admin", "employee", "farmer"].includes(role || "");
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Farmers are registered by an admin with a phone number and no email, so
      // resolve whatever was typed to the address the account was created under.
      let email = loginId.trim();
      if (!email.includes("@")) {
        const resolved = await postApi<{ email: string }>("/auth/resolve-login", {
          loginId: email,
        }).catch(() => null);
        if (resolved?.email) email = resolved.email;
      }

      const { data, error } = await signIn.email({
        email,
        password,
      });

      if (error) {
        toast.error(error.message || "Invalid credentials");
        setLoading(false);
        return;
      }

      toast.success("Welcome back!");
      
      const role = (data?.user as any)?.role as string | undefined;
      const staff = isStaffRole(role);
      const fallback = staff ? "/dashboard" : "/account";
      const requested = params.get("redirect");
      
      const canUseRequested = (target: string) => {
        if (!target.startsWith("/")) return false;
        if (target.startsWith("/dashboard")) return staff;
        return !staff;
      };
      
      const redirect = requested && canUseRequested(requested) ? requested : fallback;
      router.push(redirect);
    } catch {
      toast.error("An error occurred during sign in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell min-h-screen flex items-center justify-center p-4">
      <div className="auth-card w-full max-w-md rounded-lg p-8">
        <div className="text-center mb-6">
          <Link href="/" className="logo auth-logo">
            <img src="/assets/images/logo.png" className="dark-logo" alt="GauGram" width={220} />
            <img src="/assets/images/white-logo.png" className="white-logo" alt="GauGram" width={220} />
          </Link>
          <h5 className="text-2xl font-bold">Sign In</h5>
          <p className="text-gray-500 text-sm mt-1">Access your GauGram account</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Email or phone number</label>
            <input
              className="form-control w-full"
              // Not type="email" — the browser would reject a phone number
              // before the form ever reaches the resolver.
              type="text"
              inputMode="email"
              autoComplete="username"
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <PasswordInput
              className="form-control w-full"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div className="text-right">
            <Link href="/forgot-password" className="text-sm text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          <button type="submit" className="btn btn-primary w-100" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
        <p className="text-center text-sm mt-4 text-gray-500">
          Don&apos;t have an account? <Link href="/signup" className="text-primary">Sign up</Link>
        </p>
        <p className="text-center text-sm mt-2">
          <Link href="/">← Back to home</Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
