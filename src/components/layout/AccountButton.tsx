"use client";

import Link from "next/link";
import { useSession } from "@/lib/auth-client";

/** "Shiv Prakash Suman" → "SP", "Meena" → "M" */
function initialsOf(name?: string | null) {
  const parts = String(name ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

/** Only the first name fits the header; the full one stays in the tooltip. */
function shortName(name?: string | null) {
  const first = String(name ?? "").trim().split(/\s+/)[0] || "Account";
  return first.length > 12 ? `${first.slice(0, 11)}…` : first;
}

export function AccountButton() {
  const { data: session, isPending } = useSession();
  const user = session?.user as
    | { name?: string; email?: string; image?: string; avatar?: string }
    | undefined;

  // Hold the same footprint while the session resolves, so the header does not
  // jump between "Login" and the signed-in pill on every page load.
  if (isPending) {
    return <span className="account-btn account-btn--loading" aria-hidden="true" />;
  }

  if (!user) {
    return (
      <Link href="/login" className="account-btn account-btn--guest">
        <i className="fa-regular fa-user" aria-hidden="true" />
        <span className="account-btn__label">Login</span>
      </Link>
    );
  }

  const picture = user.image || user.avatar;

  return (
    <Link
      href="/account"
      className="account-btn account-btn--user"
      title={user.name || user.email}
    >
      {picture ? (
        // Plain <img>: these are arbitrary remote avatars, and next/image would
        // reject any host not listed in next.config.
        <img className="account-btn__avatar" src={picture} alt="" />
      ) : (
        <span className="account-btn__avatar account-btn__avatar--initials" aria-hidden="true">
          {initialsOf(user.name)}
        </span>
      )}
      <span className="account-btn__label">{shortName(user.name)}</span>
    </Link>
  );
}
