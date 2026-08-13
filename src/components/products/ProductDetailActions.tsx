"use client";

import Link from "next/link";
import { useCartStore } from "@/stores/cart-store";
import type { Product } from "@/types";

interface ProductDetailActionsProps {
  product: Product;
  price: number;
  image: string;
}

export function ProductDetailActions({ product, price, image }: ProductDetailActionsProps) {
  const addItem = useCartStore((s) => s.addItem);

  const handleAdd = () => {
    addItem({
      productId: product._id,
      name: product.name,
      price,
      quantity: 1,
      image,
      gstPercent: product.gstPercent,
    });
  };

  return (
    <div className="d-flex flex-wrap gap-2">
      <button type="button" className="btn btn-primary" onClick={handleAdd}>
        ADD TO CART <i className="bi bi-arrow-right" />
      </button>
      <Link href="/checkout" className="btn btn-primary">
        BUY NOW
      </Link>
    </div>
  );
}
