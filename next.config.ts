import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Product/CMS media lives on ImageKit; next/image rejects any host not listed here.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "ik.imagekit.io",
        pathname: "/shivsuman/**",
      },
    ],
  },
};

export default nextConfig;
