"use client";

import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { AccountProfilePanel } from "@/components/account/AccountProfilePanel";
import { useAuthStore } from "@/stores/auth-store";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function AccountPage() {
  const { user, isAuthenticated, isInitialized, logout } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    // Wait for the persisted auth to rehydrate — redirecting before that would
    // bounce an already-logged-in user to /login on first paint.
    if (isInitialized && !isAuthenticated) router.push("/login?redirect=/account");
  }, [isInitialized, isAuthenticated, router]);

  if (!isInitialized || !user) return null;

  return (
    <>
      <Breadcrumb title="My Account" />
      <section className="bd-py-default">
        <div className="container">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
            <div>
              <h3 className="mb-1">Hello, {user.name}</h3>
              <p className="text-muted mb-0">
                {user.email} · Role: <span className="text-capitalize">{user.role?.replace("_", " ")}</span>
              </p>
            </div>
            <div className="d-flex gap-2 flex-wrap">
              <Link href="/account/orders" className="btn btn-primary btn-sm">
                My Orders
              </Link>
              <Link href="/account/khata" className="btn btn-primary btn-sm">
                Monthly Account
              </Link>
              <Link href="/track-order" className="btn btn-outline-primary btn-sm">
                Track Order
              </Link>
              <Link href="/wishlist" className="btn btn-outline-primary btn-sm">
                Wishlist
              </Link>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => logout().then(() => router.push("/"))}
              >
                Logout
              </button>
            </div>
          </div>
          <AccountProfilePanel />
        </div>
      </section>
    </>
  );
}
