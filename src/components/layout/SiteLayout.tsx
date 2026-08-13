"use client";

import { useState } from "react";
import { PublicSettingsProvider, type PublicSettingsMap } from "@/contexts/public-settings-context";
import { Marquee } from "./Marquee";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { MobileFooter } from "./MobileFooter";
import { MobileNav } from "./MobileNav";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { ScrollReveal } from "./ScrollReveal";

export function SiteLayout({
  children,
  initialSettings,
}: {
  children: React.ReactNode;
  initialSettings?: PublicSettingsMap;
}) {
  const [navOpen, setNavOpen] = useState(false);

  return (
    <PublicSettingsProvider initialSettings={initialSettings}>
      <ScrollReveal />
      <Marquee />
      <Header />
      <MobileNav open={navOpen} onClose={() => setNavOpen(false)} />
      <div id="content" className="bd-content">
        {children}
      </div>
      <Footer />
      <MobileFooter onMenuClick={() => setNavOpen(true)} />
      <CartDrawer />
    </PublicSettingsProvider>
  );
}
