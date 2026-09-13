"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { RedirectIfSignedIn } from "@/components/auth/RedirectIfSignedIn";
import { signUp } from "@/lib/auth-client";
import { postAuthDestination } from "@/lib/auth-redirect";

function SignupForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await signUp.email({
        email: form.email,
        password: form.password,
        name: form.name,
      });

      if (error) {
        toast.error(error.message || "Registration failed");
        return;
      }

      toast.success("Account created successfully!");
      // Sign-up always mints a customer, so this is My Account — but it goes
      // through the same helper as sign-in so the two can never disagree, and
      // so a `?redirect=` from checkout brings them back to their cart.
      const role = (data?.user as { role?: string } | undefined)?.role;
      router.replace(postAuthDestination(role, params.get("redirect")));
    } catch (err: any) {
      toast.error(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell min-h-screen flex items-center justify-center p-4">
      <RedirectIfSignedIn />
      <div className="auth-card w-full max-w-md rounded-lg p-8">
        <div className="text-center mb-6">
          <Link href="/" className="logo auth-logo">
            <img src="/assets/images/logo-sm.webp" className="dark-logo" alt="GauGram" width={220} />
            <img src="/assets/images/white-logo-sm.webp" className="white-logo" alt="GauGram" width={220} />
          </Link>
          <h5 className="text-2xl font-bold">Create Account</h5>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Name</label>
            <input
              className="form-control w-full"
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              className="form-control w-full"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <PasswordInput
              className="form-control w-full"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              minLength={8}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Confirm password</label>
            <PasswordInput
              className="form-control w-full"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              required
              minLength={8}
            />
          </div>
          <button type="submit" className="btn btn-primary w-100" disabled={loading}>
            {loading ? "Creating..." : "Sign Up"}
          </button>
        </form>
        <p className="text-center text-sm mt-4">
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
        <p className="text-center text-sm mt-2">
          <Link href="/">← Back to home</Link>
        </p>
      </div>
    </div>
  );
}

export default function SignupPage() {
  // `useSearchParams` needs a boundary above it, same as the login page.
  return (
    <Suspense>
      <SignupForm />
    </Suspense>
  );
}

