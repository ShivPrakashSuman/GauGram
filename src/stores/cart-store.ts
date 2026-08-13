"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem } from "@/types";

interface CartState {
  items: CartItem[];
  couponCode: string | null;
  couponDiscount: number;
  deliveryFee: number;
  open: boolean;
  setOpen: (open: boolean) => void;
  addItem: (item: CartItem) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  setCoupon: (code: string | null, discount?: number) => void;
  setDeliveryFee: (fee: number) => void;
  clearCart: () => void;
  subtotal: () => number;
  tax: () => number;
  total: () => number;
  count: () => number;
}

// Products carry their own GST rate (0/5/12/18/28). A flat rate here made the
// cart total disagree with the total the server computes at checkout, so this is
// only the fallback for a line added before the rate was tracked.
const FALLBACK_GST_PERCENT = 5;

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      couponCode: null,
      couponDiscount: 0,
      deliveryFee: 0,
      open: false,
      setOpen: (open) => set({ open }),

      addItem: (item) => {
        const existing = get().items.find((i) => i.productId === item.productId);
        if (existing) {
          set({
            items: get().items.map((i) =>
              i.productId === item.productId
                ? { ...i, quantity: i.quantity + item.quantity }
                : i
            ),
            open: true,
          });
        } else {
          set({ items: [...get().items, item], open: true });
        }
      },

      removeItem: (productId) =>
        set({ items: get().items.filter((i) => i.productId !== productId) }),

      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId);
          return;
        }
        set({
          items: get().items.map((i) =>
            i.productId === productId ? { ...i, quantity } : i
          ),
        });
      },

      setCoupon: (code, discount = 0) =>
        set({ couponCode: code, couponDiscount: discount }),

      setDeliveryFee: (fee) => set({ deliveryFee: fee }),

      clearCart: () =>
        set({ items: [], couponCode: null, couponDiscount: 0, deliveryFee: 0 }),

      subtotal: () =>
        get().items.reduce((sum, i) => sum + i.price * i.quantity, 0),

      tax: () =>
        Math.round(
          get().items.reduce(
            (sum, i) =>
              sum + (i.price * i.quantity * (i.gstPercent ?? FALLBACK_GST_PERCENT)) / 100,
            0
          )
        ),

      total: () => {
        const base =
          get().subtotal() + get().tax() + get().deliveryFee - get().couponDiscount;
        return Math.max(0, base);
      },

      count: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
    }),
    {
      name: "gaugram-cart",
      skipHydration: true,
      partialize: (state) => ({
        items: state.items,
        couponCode: state.couponCode,
        couponDiscount: state.couponDiscount,
        deliveryFee: state.deliveryFee,
      }),
    }
  )
);
