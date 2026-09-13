"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  socialLinksFromSettings,
  usePublicSettings,
} from "@/contexts/public-settings-context";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/shop", label: "Shop" },
  { href: "/blog", label: "Blog" },
  { href: "/store-locator", label: "Store Locator" },
  { href: "/contact", label: "Contact" },
  { href: "/faq", label: "FAQ" },
  { href: "/account", label: "Account" },
];

interface MobileNavProps {
  open: boolean;
  onClose: () => void;
}

export function MobileNav({ open, onClose }: MobileNavProps) {
  const pathname = usePathname();
  const { settings } = usePublicSettings();
  const socials = socialLinksFromSettings(settings);

  return (
    <>
      <div
        className={cn(
          "fixed inset-0 bg-black/50 z-[1040] transition-opacity lg:hidden",
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        onClick={onClose}
        aria-hidden={!open}
      />
      <nav
        className={cn(
          "mobile-nav-drawer fixed top-0 left-0 h-full w-[min(300px,88vw)] z-[1050] shadow-xl transition-transform duration-300 ease-out lg:hidden flex flex-col",
          open ? "translate-x-0" : "-translate-x-full"
        )}
        aria-hidden={!open}
      >
        <div className="p-3 border-b border-black/10 flex justify-between items-center">
          <Link href="/" className="logo">
            <img src="/assets/images/logo-sm.webp" className="dark-logo" alt="GauGram" width={150} />
            <img src="/assets/images/white-logo-sm.webp" className="white-logo" alt="GauGram" width={150} />
          </Link>
          <button type="button" className="btn btn-primary header-icon-btn" onClick={onClose} aria-label="Close menu">
            <i className="fa fa-times" />
          </button>
        </div>
        <ul className="flex flex-col p-3 gap-1 flex-1 overflow-y-auto hide-scrollbar">
          {LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                onClick={onClose}
                className={cn(
                  "nav-link-mobile",
                  pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href))
                    ? "active"
                    : "hover:bg-black/5 dark:hover:bg-white/10"
                )}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        {socials.length > 0 && (
          <div className="p-3 pb-5 mb-5 border-t border-black/10">
            <p className="text-xs mb-2">Follow us</p>
            <div className="d-flex gap-3">
              {socials.map((s) => (
                <a key={s.key} href={s.url} target="_blank" rel="noreferrer" className="text-primary header-icon-btn">
                  <i className={s.icon} />
                </a>
              ))}
            </div>
          </div>
        )}
      </nav>
    </>
  );
}
