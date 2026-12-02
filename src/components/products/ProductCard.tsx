"use client";

import Link from "next/link";
import { toast } from "sonner";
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

  // `inWishlist` is still the pre-toggle value here, so the message describes
  // what the click just did.
  const handleWishlist = () => {
    toggleWishlist(product);
    toast.success(inWishlist ? "Removed from wishlist" : "Added to wishlist");
  };

  // Solid vs outline heart carries the wishlist state, not colour alone: the
  // carousel card's `.box-hover:hover` rule forces the icon to `#fff !important`,
  // so a colour-only cue is invisible for as long as the cursor is on the card —
  // which is always, at the moment of the click.
  //
  // The `mounted` guard is what keeps hydration honest, and *every* rendered
  // attribute has to use it. The wishlist store is `persist` with
  // `skipHydration`, so the server always renders "not wishlisted" and the
  // client only learns otherwise once `providers.tsx` rehydrates — reading the
  // raw store value in markup makes the first client render disagree with the
  // server's HTML.
  const wishlisted = mounted && inWishlist;

  const wishlistBtn = (
    <button
      type="button"
      className="border-0 bg-transparent p-0"
      onClick={handleWishlist}
      aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
      aria-pressed={wishlisted}
    >
      <i
        className={`${wishlisted ? "fa-solid" : "fa-regular"} fa-heart ${
          wishlisted ? "is-wishlisted" : ""
        }`}
      />
    </button>
  );

  const cartBtn = (
    <button type="button" onClick={handleAdd} aria-label="Add to cart">
      <i className="fa fa-cart-shopping" />
    </button>
  );

  const viewLink = (
    <Link href={`/shop/${product._id}`} aria-label={`View ${product.name}`}>
      <i className="fa fa-eye" />
    </Link>
  );

  // The carousel card keeps the theme's corner stack: the heart is always
  // visible, the rest slide out of `.social-icon ul` on hover.
  const floatingActions = (
    <div className="social-icon">
      <span className="plus-btn">{wishlistBtn}</span>
      <ul>
        <li>{cartBtn}</li>
        <li>{viewLink}</li>
      </ul>
    </div>
  );

  // The grid card lays them out as a plain row above ORDER NOW instead. Nothing
  // is hover-gated, so all three work on touch, and nothing overlaps the image.
  const rowActions = (
    <div className="product-actions">
      {wishlistBtn}
      {cartBtn}
      {viewLink}
    </div>
  );

  if (variant === "grid") {
    return (
      <div className="best-food-items">
        <div className="bd-menu-img">
          <Link href={`/shop/${product._id}`}>
            <SafeImage
              src={image}
              alt={product.name}
              width={280}
              height={280}
              sizes="(max-width: 576px) 100vw, (max-width: 992px) 50vw, 280px"
            />
          </Link>
          <div className="circle-shape">
            <img
              className="circle360"
              src="/assets/images/food-items/circleShape.png"
              alt=""
              width={174}
              height={174}
              loading="lazy"
              decoding="async"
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
          {rowActions}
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
          <SafeImage
            src={image}
            alt={product.name}
            width={300}
            height={300}
            sizes="(max-width: 576px) 100vw, (max-width: 992px) 50vw, 300px"
          />
        </Link>
        <div className="circle-shape">
          <img
            className="circle360"
            src="/assets/images/food-items/circleShape.png"
            alt=""
            width={174}
            height={174}
            loading="lazy"
            decoding="async"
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
        {floatingActions}
        <button type="button" className="btn btn-primary" onClick={handleAdd}>
          ORDER NOW <i className="bi bi-arrow-right" />
        </button>
      </div>
      <div className="fire">
        <img src="/assets/images/fire.png" alt="" width={300} height={28} loading="lazy" decoding="async" />
      </div>
    </div>
  );
}
