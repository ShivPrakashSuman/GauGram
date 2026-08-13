import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Dashboard auth is enforced client-side after bootstrap; server-side blocking
 * here caused false redirects on reload, so /dashboard just passes through.
 *
 * /api/* gets CORS handling so the same endpoints can serve a phone app or a
 * separate front-end. Native apps ignore CORS entirely, but anything running in
 * a WebView or browser shell needs it.
 */

// Same-origin (the website itself) is always allowed and never listed here.
// Set API_ALLOWED_ORIGINS to a comma-separated list to admit others, e.g.
// "capacitor://localhost,http://localhost:8100,https://app.gaugram.in".
const ALLOWED = (process.env.API_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

function corsHeaders(origin: string | null) {
  const headers = new Headers();
  if (!origin || !ALLOWED.includes(origin)) return headers;

  headers.set("Access-Control-Allow-Origin", origin);
  // Credentials are on so cookie sessions keep working; that forbids "*" as the
  // allowed origin, which is why each one has to be listed.
  headers.set("Access-Control-Allow-Credentials", "true");
  headers.set("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  headers.set("Vary", "Origin");
  return headers;
}

export function proxy(request: NextRequest) {
  if (!request.nextUrl.pathname.startsWith("/api/")) return NextResponse.next();

  const origin = request.headers.get("origin");
  const headers = corsHeaders(origin);

  // Preflight never reaches the route handler.
  if (request.method === "OPTIONS") {
    return new NextResponse(null, { status: 204, headers });
  }

  const response = NextResponse.next();
  headers.forEach((value, key) => response.headers.set(key, value));
  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/api/:path*"],
};
