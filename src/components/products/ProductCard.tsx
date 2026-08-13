"use client";

import Link from "next/link";
import { SafeImage } from "@/components/ui/SafeImage";
import { formatPrice } from "@/lib/utils";
import { useCartStore } from "@/stores/cart-store";
import { useWishlistStore } from "@/stores/wishlist-store";
import { useMounted } from "@/hooks/useMounted";
import type { Product } from "@/types";

interface ProductCardProps {
  product: Product;
  variant?: "carousel" | "grid";
  active?: boolean;
}

export function ProductCard({ product, variant = "carousel", active }: ProductCardProps) {
  const addItem = useCartStore((s) => s.addItem);
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const inWishlist = useWishlistStore((s) => s.has(product._id));
  const mounted = useMounted();
  const image = product.images?.[0] || "/assets/images/food-items/item1_1.png";
  const price = product.salePrice ?? product.price;
  const original = product.salePrice ? product.price : undefined;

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

  if (variant === "grid") {
    return (
      <div className="best-food-items">
        <div className="bd-menu-img">
          <Link href={`/shop/${product._id}`}>
            <SafeImage src={image} alt={product.name} width={280} height={280} />
          </Link>
          <div className="circle-shape">
            <img
              className="circle360"
              src="/assets/images/food-items/circleShape.png"
              alt=""
            />
          </div>
        </div>
        <div className="bd-menu-content">
          <h3 className="menu-title">
            <Link href={`/shop/${product._id}`}>{product.name}</Link>
          </h3>
          <p className="menu-desc">{product.description?.slice(0, 60) || "Fresh & delicious"}</p>
          <div className="menu-price">
            <ins>
              <span className="woocommerce-Price-amount amount">
                {formatPrice(price)}
              </span>
            </ins>
            {original && (
              <del aria-hidden="true">
                <span className="woocommerce-Price-amount amount">
                  {formatPrice(original)}
                </span>
              </del>
            )}
          </div>
          <button type="button" className="btn btn-primary mt-2" onClick={handleAdd}>
            ORDER NOW <i className="bi bi-arrow-right" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`best-selling-items box-hover ${active ? "active" : ""}`}>
      <div className="bd-menu-img">
        <Link href={`/shop/${product._id}`}>
          <SafeImage src={image} alt={product.name} width={300} height={300} />
        </Link>
        <div className="circle-shape">
          <img
            className="circle360"
            src="/assets/images/food-items/circleShape.png"
            alt=""
          />
        </div>
      </div>
      <div className="bd-menu-content">
        <h3 className="menu-title">
          <Link href={`/shop/${product._id}`}>{product.name}</Link>
        </h3>
        <p className="menu-desc">{product.description?.slice(0, 50) || "Fresh & delicious"}</p>
        <div className="menu-price">
          <ins>
            <span className="woocommerce-Price-amount amount">{formatPrice(price)}</span>
          </ins>
          {original && (
            <del aria-hidden="true">
              <span className="woocommerce-Price-amount amount">{formatPrice(original)}</span>
            </del>
          )}
        </div>
        <div className="social-icon">
          <span className="plus-btn">
            <button
              type="button"
              className="border-0 bg-transparent p-0"
              onClick={() => toggleWishlist(product)}
              aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
            >
              <i className={`fa fa-heart ${mounted && inWishlist ? "text-primary" : ""}`} />
            </button>
          </span>
          <ul>
            <li>
              <button type="button" onClick={handleAdd} aria-label="Add to cart">
                <i className="fa fa-cart-shopping" />
              </button>
            </li>
            <li>
              <Link href={`/shop/${product._id}`}><i className="fa fa-eye" /></Link>
            </li>
          </ul>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleAdd}>
          ORDER NOW <i className="bi bi-arrow-right" />
        </button>
      </div>
      <div className="fire">
        <img src="/assets/images/fire.png" alt="" />
      </div>
    </div>
  );
}
