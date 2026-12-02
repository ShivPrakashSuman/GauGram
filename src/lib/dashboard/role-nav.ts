import type { UserRole } from "@/types";

export type NavItem = { href: string; label: string };

const ADMIN_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/dashboard/pos", label: "New Sale (POS)" },
  { href: "/dashboard/people", label: "People" },
  { href: "/dashboard/products", label: "Products" },
  { href: "/dashboard/categories", label: "Categories" },
  { href: "/dashboard/orders", label: "Orders" },
  { href: "/dashboard/customers", label: "Customers" },
  { href: "/dashboard/customer-ledger", label: "Customer Khata" },
  { href: "/dashboard/farmers", label: "Farmers" },
  { href: "/dashboard/employees", label: "Employees" },
  { href: "/dashboard/milk-collection", label: "Milk Collection" },
  { href: "/dashboard/monthly-notifications", label: "Monthly Notify" },
  { href: "/dashboard/expenses", label: "Expenses" },
  { href: "/dashboard/profit-loss", label: "Profit / Loss" },
  { href: "/dashboard/notifications", label: "Notifications" },
  { href: "/dashboard/testimonials", label: "Testimonials" },
  { href: "/dashboard/blogs", label: "Blog CMS" },
  { href: "/dashboard/settings", label: "Settings" },
];

export function getNavForRole(role?: UserRole, department?: string): NavItem[] {
  void department;
  if (role === "super_admin") {
    // Brand owner also manages franchises
    return [...ADMIN_NAV, { href: "/dashboard/franchises", label: "Franchises" }];
  }
  if (role === "admin") return ADMIN_NAV;
  return [];
}

/** Same rule as `isStaffRole`; kept as a name that reads better at call sites. */
export { isStaffRole as canAccessDashboard } from "@/lib/auth-redirect";

export function isDeliveryEmployee(department?: string) {
  return department === "delivery";
}

const ADMIN_PREFIXES = ["/dashboard"];

export function canAccessRoute(pathname: string, role?: UserRole, department?: string): boolean {
  void department;
  const path = pathname.split("?")[0];
  if (role === "super_admin" || role === "admin") {
    return ADMIN_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
  }
  return false;
}
