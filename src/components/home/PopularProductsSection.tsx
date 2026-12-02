import { ProductCard } from "@/components/products/ProductCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { Product } from "@/types";

interface PopularProductsSectionProps {
  products: Product[];
}

export function PopularProductsSection({ products }: PopularProductsSectionProps) {
  return (
    <section className="best-food-section bd-py-default">
      <div className="container">
        <SectionHeading subTitle="Best Foods" title="Popular Food Items" accentWords={2} className="mb-4" />
        <div className="card-wrap">
          <div className="row">
            {products.slice(0, 8).map((product) => (
              <div key={product._id} className="col-lg-3 col-sm-6 col-12 mb-4">
                <ProductCard product={product} variant="grid" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
