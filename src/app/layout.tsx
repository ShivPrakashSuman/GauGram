import type { Metadata } from "next";
import { Toaster } from "sonner";
import { Providers } from "./providers";
import "./globals.css";
import { TemplateStyles } from "@/components/layout/TemplateStyles";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
const DESCRIPTION =
  "Premium dairy & bakery — fresh milk, artisan bread, farm-to-table delivery within 2KM.";

export const metadata: Metadata = {
  // Without a base, Next cannot turn relative image paths into the absolute URLs
  // that link previews require.
  metadataBase: new URL(SITE_URL),
  title: {
    default: "GauGram Dairy & Bakery",
    template: "%s | GauGram",
  },
  description: DESCRIPTION,
  keywords: ["dairy", "bakery", "milk", "Kota", "GauGram", "fresh delivery"],
  // A link shared on WhatsApp showed a bare URL with no title or picture. These
  // give it a proper card — which matters when that is how most customers pass
  // the shop around.
  openGraph: {
    type: "website",
    siteName: "GauGram Dairy & Bakery",
    title: "GauGram Dairy & Bakery",
    description: DESCRIPTION,
    url: SITE_URL,
    locale: "en_IN",
    images: [{ url: "/assets/images/logo.png", width: 1200, height: 630, alt: "GauGram Dairy & Bakery" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "GauGram Dairy & Bakery",
    description: DESCRIPTION,
    images: ["/assets/images/logo.png"],
  },
  alternates: { canonical: "/" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <TemplateStyles />
      </head>
      <body className="light-mode" suppressHydrationWarning>
        {/*
          Must be the first thing in <body>: it needs document.body to exist, and
          it has to run before paint. The header used to be the only thing
          applying the theme, so any page without it — login, signup, forgot
          password, 404 — snapped back to light-mode on navigation.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var d=localStorage.getItem("theme-mode")==="dark-mode";var c=document.body.classList;c.toggle("dark-mode",d);c.toggle("light-mode",!d);}catch(e){}})();`,
          }}
        />
        <Providers>
          {children}
          <Toaster position="top-right" richColors />
        </Providers>
      </body>
    </html>
  );
}
