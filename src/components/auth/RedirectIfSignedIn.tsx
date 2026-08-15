"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { postAuthDestination } from "@/lib/auth-redirect";

/**
 * Keeps a signed-in visitor off the login and sign-up forms.
 *
 * Without this, someone who is already logged in — or who taps a stale "Sign in"
 * link, or hits Back after signing in — lands on a form asking them to log in
 * again, with no hint that they already are. `replace` rather than `push` so the
 * Back button does not drop them right back onto it.
 */
export function RedirectIfSignedIn() {
  const { user, isAuthenticated, isInitialized } = useAuthStore();
  const router = useRouter();
  const params = useSearchParams();

  useEffect(() => {
    // The session resolves asynchronously; acting before it settles would fire
    // on every first paint, including for genuinely signed-out visitors.
    if (!isInitialized || !isAuthenticated) return;
    router.replace(postAuthDestination((user as { role?: string })?.role, params.get("redirect")));
  }, [isInitialized, isAuthenticated, user, params, router]);

  return null;
}
