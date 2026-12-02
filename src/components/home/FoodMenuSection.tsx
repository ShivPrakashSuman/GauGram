"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { SafeImage } from "@/components/ui/SafeImage";
import { formatPrice } from "@/lib/utils";
import type { Category, Product } from "@/types";

interface FoodMenuSectionProps {
  products: Product[];
  categories?: Category[];
}

function productFilterClass(product: Product, categories: Category[]): string {
  const cat = product.category;
  if (typeof cat === "object" && cat?.slug) return cat.slug;
  if (typeof cat === "string") {
    const found = categories.find((c) => c._id === cat || c.slug === cat);
    return found?.slug || "all";
  }
  return product.productType || "all";
}

export function FoodMenuSection({ products, categories = [] }: FoodMenuSectionProps) {
  const tabs = useMemo(() => {
    const fromCats = categories.slice(0, 6).map((c) => ({
      id: c.slug,
      label: c.name,
      image: c.image,
      filter: (p: Product) => productFilterClass(p, categories) === c.slug,
    }));
    if (fromCats.length) {
      return [{ id: "all", label: "All", image: undefined, filter: () => true }, ...fromCats];
    }
    const types = Array.from(new Set(products.map((p) => p.productType).filter(Boolean))) as string[];
    return [
      { id: "all", label: "All", image: undefined, filter: () => true },
      ...types.map((t) => ({
        id: t,
        label: t.charAt(0).toUpperCase() + t.slice(1).replace("_", " "),
        image: undefined,
        filter: (p: Product) => p.productType === t,
      })),
    ];
  }, [products, categories]);

  const [activeTab, setActiveTab] = useState("all");

  const filtered = products.filter(tabs.find((t) => t.id === activeTab)?.filter ?? (() => true));

  if (!products.length) return null;

  return (
    <section className="food-menu-section bd-py-default">
      <div className="container">
        <div className="title-area">
          <div className="sub-title text-center wow fadeInUp">Best Food Menu</div>
          <h1 className="title wow fadeInUp">Our Best foods menus</h1>
        </div>
        <div className="card-wrap mt-3 mt-md-4 mt-lg-5">
          <div className="row">
            <div className="col-12">
              <div className="nav menu-tabs">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`nav-link filter ${activeTab === tab.id ? "active" : ""}`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    {tab.image && (
                      <SafeImage src={tab.image} alt="" width={40} height={40} sizes="40px" />
                    )}
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="col-12">
              <div className="food-menu-wrap" id="menuFilter">
                {filtered.map((product) => {
                  const mixClass = productFilterClass(product, categories);
                  return (
                    <div key={product._id} className={`${mixClass}`}>
                      <div className="food-menu">
                        <div className="food-menu_img">
                          <SafeImage
                            src={product.images?.[0] || "/assets/images/food-items/item1_1.png"}
                            alt={product.name}
                            width={92}
                            height={92}
                            sizes="92px"
                            style={{ objectFit: "cover", width: "100%", height: "100%" }}
                          />
                        </div>
                        <div className="food-menu_content">
                          <h3 className="food-menu_title">
                            <Link href={`/shop/${product._id}`}>{product.name}</Link>
                          </h3>
                          <p className="food-menu_desc">
                            {product.description?.slice(0, 60) || "Fresh & delicious"}
                          </p>
                          <div className="product-rating">
                            <div className="star-rating" role="img" aria-label="Rated 5 out of 5">
                              <i className="fa-solid fa-star" />
                              <i className="fa-solid fa-star" />
                              <i className="fa-solid fa-star" />
                              <i className="fa-solid fa-star" />
                              <i className="fa-solid fa-star-half-stroke" />
                            </div>
                          </div>
                        </div>
                        <span className="food-menu_price">
                          <span className="woocommerce-Price-amount amount">
                            <bdi>{formatPrice(product.salePrice ?? product.price)}</bdi>
                          </span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
