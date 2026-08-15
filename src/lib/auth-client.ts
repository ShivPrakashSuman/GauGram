import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  // In the browser this must be the page's own origin, never a baked-in URL.
  // NEXT_PUBLIC_APP_URL is inlined at build time, so when the deployment was
  // served from a different hostname than that variable named, every auth call
  // became cross-origin: the preflight hit the alias' redirect and Chrome
  // refused it ("Redirect is not allowed for a preflight request"), which took
  // down sign-up, sign-in and useSession() together. Same-origin has no
  // preflight at all, so no hostname can ever break it again.
  //
  // On the server there is no window; nothing here fetches during render, so
  // the env value is only a placeholder for the client factory.
  baseURL:
    typeof window === "undefined"
      ? process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
      : window.location.origin,
});

export const { signIn, signUp, signOut, useSession } = authClient;
