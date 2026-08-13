import { ProductCard } from "@/components/products/ProductCard";
import type { Product } from "@/types";

interface PopularProductsSectionProps {
  products: Product[];
}

export function PopularProductsSection({ products }: PopularProductsSectionProps) {
  return (
    <section className="best-food-section bd-py-default">
      <div className="container">
        <div className="title-area">
          <div className="sub-title text-center wow fadeInUp">Best Foods</div>
          <h1 className="title wow fadeInUp">Popular Food Items</h1>
        </div>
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
