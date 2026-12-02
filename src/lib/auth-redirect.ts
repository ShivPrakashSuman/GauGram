/**
 * Where a signed-in person belongs, in one place.
 *
 * The staff list had drifted into four copies — the login page, the auth store,
 * the dashboard guard and `role-nav` each kept their own — so a role added in
 * one of them would silently route people wrong everywhere else. Everything
 * imports it from here now.
 */
const STAFF_ROLES = ['super_admin', 'admin'];

/** Anyone whose home is the main admin dashboard rather than the storefront account page. */
export function isStaffRole(role?: string) {
  return STAFF_ROLES.includes(role || '');
}

/** The landing page for a role: admins go to the dashboard; farmers, employees, and customers go to My Account. */
export function homeForRole(role?: string) {
  return isStaffRole(role) ? '/dashboard' : '/account';
}

/**
 * Where to send someone the moment they finish signing in or signing up.
 *
 * A `?redirect=` is honoured only when it is a path on this site *and* it suits
 * the role — otherwise a customer bounced off /dashboard would be sent straight
 * back to a page they cannot open, and would loop. Anything else falls back to
 * the role's own home.
 */
export function postAuthDestination(role: string | undefined, requested?: string | null) {
  const fallback = homeForRole(role);
  if (!requested) return fallback;

  // Must be a same-site absolute path. `//evil.com` and `https://evil.com` are
  // both rejected: an open redirect on a login form is how phishing gets its
  // credibility.
  if (!requested.startsWith('/') || requested.startsWith('//')) return fallback;

  const staff = isStaffRole(role);
  if (requested.startsWith('/dashboard')) return staff ? requested : fallback;
  // Staff have no use for the storefront's account pages.
  if (requested.startsWith('/account')) return staff ? fallback : requested;
  return requested;
}
