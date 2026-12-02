"use client";

import { TemplateCarousel } from "@/components/ui/TemplateCarousel";
import { ProductCard } from "@/components/products/ProductCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { Product } from "@/types";

interface BestSellingSectionProps {
  products: Product[];
}

export function BestSellingSection({ products }: BestSellingSectionProps) {
  if (!products.length) return null;
  return (
    <section className="best-selling-section bd-py-default">
      <div className="container">
        <SectionHeading subTitle="Popular Dishes" title="Best Selling Dishes" accentWords={2} />
        <div className="card-wrap mt-3 mt-md-4 mt-lg-5">
          <TemplateCarousel
            className="popular-food-slider"
            slidesPerView={1}
            spaceBetween={20}
            breakpoints={{
              576: { slidesPerView: 2 },
              992: { slidesPerView: 3 },
              1200: { slidesPerView: 4 },
            }}
          >
            {products.map((p, i) => (
              <ProductCard key={p._id} product={p} active={i === 1} />
            ))}
          </TemplateCarousel>
        </div>
      </div>
    </section>
  );
}
