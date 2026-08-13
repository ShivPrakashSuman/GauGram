"use client";

import { useEffect } from "react";
import { useCartStore } from "@/stores/cart-store";
import { useWishlistStore } from "@/stores/wishlist-store";
import { SWRConfig } from "swr";
import { fetcher } from "@/lib/fetcher";

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    void useCartStore.persist.rehydrate();
    void useWishlistStore.persist.rehydrate();
  }, []);

  return (
    <SWRConfig 
      value={{ 
        fetcher,
        revalidateOnFocus: false, // Optional: disable revalidate on focus for fewer requests
      }}
    >
      {children}
    </SWRConfig>
  );
}
