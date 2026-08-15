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

const FARMER_NAV: NavItem[] = [
  { href: "/dashboard/my-payments", label: "My Milk & Payments" },
  { href: "/dashboard/my-profile", label: "My Profile" },
  { href: "/dashboard/notifications", label: "Notifications" },
];

const EMPLOYEE_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/dashboard/pos", label: "New Sale (POS)" },
  { href: "/dashboard/orders", label: "Orders" },
  { href: "/dashboard/my-profile", label: "My Profile" },
  { href: "/dashboard/my-purchases", label: "My Purchases" },
  { href: "/dashboard/notifications", label: "Notifications" },
];

const DELIVERY_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/dashboard/orders", label: "Deliveries" },
  { href: "/dashboard/my-profile", label: "My Profile" },
  { href: "/dashboard/notifications", label: "Notifications" },
];

export function getNavForRole(role?: UserRole, department?: string): NavItem[] {
  if (role === "super_admin") {
    // Brand owner also manages franchises
    return [...ADMIN_NAV, { href: "/dashboard/franchises", label: "Franchises" }];
  }
  if (role === "admin") return ADMIN_NAV;
  if (role === "farmer") return FARMER_NAV;
  if (role === "employee") {
    if (department === "delivery") return DELIVERY_NAV;
    return EMPLOYEE_NAV;
  }
  return [];
}

/** Same rule as `isStaffRole`; kept as a name that reads better at call sites. */
export { isStaffRole as canAccessDashboard } from "@/lib/auth-redirect";

export function isDeliveryEmployee(department?: string) {
  return department === "delivery";
}

const ADMIN_PREFIXES = ["/dashboard"];
const FARMER_ALLOWED = [
  "/dashboard",
  "/dashboard/my-payments",
  "/dashboard/my-profile",
  "/dashboard/notifications",
];
const EMPLOYEE_ALLOWED = [
  "/dashboard",
  "/dashboard/pos",
  "/dashboard/orders",
  "/dashboard/my-profile",
  "/dashboard/my-purchases",
  "/dashboard/notifications",
];
const DELIVERY_ALLOWED = [
  "/dashboard",
  "/dashboard/orders",
  "/dashboard/my-profile",
  "/dashboard/my-purchases",
  "/dashboard/notifications",
];

export function canAccessRoute(pathname: string, role?: UserRole, department?: string): boolean {
  const path = pathname.split("?")[0];
  if (role === "super_admin" || role === "admin") {
    return ADMIN_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
  }
  if (role === "farmer") {
    return FARMER_ALLOWED.some((p) => path === p || path.startsWith(`${p}/`));
  }
  if (role === "employee") {
    const allowed = department === "delivery" ? DELIVERY_ALLOWED : EMPLOYEE_ALLOWED;
    return allowed.some((p) => path === p || path.startsWith(`${p}/`));
  }
  return false;
}
