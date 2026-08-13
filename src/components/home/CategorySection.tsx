"use client";

import Link from "next/link";
import { SafeImage } from "@/components/ui/SafeImage";
import { TemplateCarousel } from "@/components/ui/TemplateCarousel";
import type { Category } from "@/types";

const SLUG_CLASS: Record<string, string> = {
  vegetables: "vegetables",
  milk: "milk",
  meat: "meat",
  cleaning: "cleaning",
  coffee: "coffee",
  fresh: "fresh",
  dairy: "milk",
  bakery: "bakery",
  beverages: "beverages",
  sweets: "fresh",
  "ghee-and-butter": "ghee-and-butter",
  "paneer-and-cheese": "paneer-and-cheese",
};

interface CategorySectionProps {
  categories?: Category[];
}

export function CategorySection({ categories = [] }: CategorySectionProps) {
  const items = categories;
  if (!items.length) return null;

  return (
    <section className="category-section bd-py-default1">
      <div className="container">
        <div className="title-area">
          <div className="sub-title text-center wow fadeInUp">Category</div>
          <h1 className="title wow fadeInUp">Our Top Category</h1>
        </div>
        <div className="card-wrap mt-3 mt-md-4 mt-lg-5">
          <TemplateCarousel
            className="category-slider"
            slidesPerView={2}
            spaceBetween={16}
            breakpoints={{
              576: { slidesPerView: 3 },
              768: { slidesPerView: 4 },
              992: { slidesPerView: 5 },
              1200: { slidesPerView: 6 },
            }}
          >
            {items.map((cat) => (
              <div
                key={cat._id}
                className={`category-items ${SLUG_CLASS[cat.slug] || "fresh"}`}
              >
                <div className="category-img">
                  <SafeImage
                    src={cat.image || `/assets/images/category/${cat.slug}.png`}
                    alt={cat.name}
                    width={80}
                    height={80}
                  />
                </div>
                <div className="category-content">
                  <h5 className="title">
                    <Link href={`/shop?category=${cat.slug}`}>{cat.name}</Link>
                  </h5>
                  <span className="count">
                    {cat.productCount != null
                      ? `${cat.productCount} Items`
                      : cat.sortOrder != null
                        ? `#${cat.sortOrder}`
                        : "0 Items"}
                  </span>
                </div>
              </div>
            ))}
          </TemplateCarousel>
        </div>
      </div>
    </section>
  );
}
