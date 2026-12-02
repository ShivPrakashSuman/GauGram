"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingCart,
  MessageSquareQuote,
  Users,
  Tractor,
  UserCog,
  Droplets,
  Receipt,
  TrendingUp,
  Bell,
  FileText,
  MapPin,
  LayoutTemplate,
  Settings,
  X,
  Send,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { getNavForRole } from "@/lib/dashboard/role-nav";

const ICONS: Record<string, LucideIcon> = {
  Dashboard: LayoutDashboard,
  Products: Package,
  Categories: FolderTree,
  Orders: ShoppingCart,
  Customers: Users,
  Farmers: Tractor,
  Employees: UserCog,
  "Milk Collection": Droplets,
  "My Milk Records": Droplets,
  Expenses: Receipt,
  "Profit / Loss": TrendingUp,
  Notifications: Bell,
  "Monthly Notify": Send,
  "Blog CMS": FileText,
  Testimonials: MessageSquareQuote,
  Locations: MapPin,
  "Homepage CMS": LayoutTemplate,
  Settings: Settings,
  "User Management": Users,
  Deliveries: ShoppingCart,
};

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const department = (user as { department?: string } | null)?.department;
  const nav = getNavForRole(user?.role, department);
  return (
    <aside
      className={cn("dashboard-sidebar", open && "is-open")}
      aria-label="Dashboard navigation"
    >
      <div className="border-b border-white/10 flex items-center justify-between shrink-0">
        <Link href="/dashboard" className="logo mx-auto">
          <img src="/assets/images/logo-sm.webp" className="dark-logo" alt="GauGram" width={200} height={66} />
          <img src="/assets/images/white-logo-sm.webp" className="white-logo" alt="GauGram" width={200} height={68} />
        </Link>
        <button
          type="button"
          className="lg:hidden text-white/70 p-1"
          onClick={onClose}
          aria-label="Close menu"
        >
          <X size={20} />
        </button>
      </div>
      <nav className="p-3 flex flex-col gap-1 flex-1">
        {nav.map(({ href, label }) => {
          const Icon = ICONS[label] || LayoutDashboard;
          return (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              className={cn(
                "dash-nav-link",
                pathname === href || (href !== "/dashboard" && pathname.startsWith(href))
                  ? "active"
                  : ""
              )}
            >
              <Icon size={18} />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
