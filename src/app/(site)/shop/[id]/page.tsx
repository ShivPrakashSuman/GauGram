import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { ProductDetailActions } from "@/components/products/ProductDetailActions";
import { ProductReviews } from "@/components/reviews/ProductReviews";
import { SafeImage } from "@/components/ui/SafeImage";
import { getProduct } from "@/lib/services/products";
import { formatPrice } from "@/lib/utils";
import type { Product } from "@/types";


// Reads live CMS/catalogue data from the API at request time, so it must not be prerendered at build.
export const dynamic = "force-dynamic";

const FALLBACK: Product = {
  _id: "fallback",
  name: "Product",
  price: 200,
  images: ["/assets/images/food-items/item1_1.png"],
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  try {
    const product = await getProduct(id);
    return { title: product.name };
  } catch {
    return { title: "Product Details" };
  }
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let product: Product | null = null;

  try {
    product = await getProduct(id);
  } catch {
    if (id.startsWith("fallback") || id.startsWith("fb-")) {
      product = { ...FALLBACK, _id: id };
    }
  }

  if (!product) notFound();

  const image = product.images?.[0] || "/assets/images/food-items/item1_1.png";
  const price = product.salePrice ?? product.price;
  const original = product.salePrice ? product.price : undefined;

  return (
    <>
      <Breadcrumb title={product.name} items={[{ label: "Home", href: "/" }, { label: "Shop", href: "/shop" }]} />
      <section className="bd-py-default">
        <div className="container">
          <div className="row gy-4 align-items-start">
            <div className="col-lg-6">
              <div className="best-food-items">
                <div className="bd-menu-img">
                  <SafeImage
                    src={image}
                    alt={product.name}
                    width={540}
                    height={540}
                    sizes="(max-width: 991px) 100vw, 540px"
                    priority
                  />
                </div>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="bd-menu-content">
                <h1 className="title mb-3">{product.name}</h1>
                <p className="menu-desc mb-3">{product.description || "Fresh & delicious"}</p>
                <div className="menu-price mb-4">
                  <ins>
                    <span className="woocommerce-Price-amount amount">{formatPrice(price)}</span>
                  </ins>
                  {original !== undefined && (
                    <del aria-hidden="true" className="ms-2">
                      <span className="woocommerce-Price-amount amount">{formatPrice(original)}</span>
                    </del>
                  )}
                </div>
                {product.stock !== undefined && (
                  <p className="mb-3">
                    <strong>Stock:</strong> {product.stock > 0 ? `${product.stock} available` : "Out of stock"}
                  </p>
                )}
                <ProductDetailActions product={product} price={price} image={image} />
                <Link href="/shop" className="btn btn-outline-primary mt-3 d-inline-block">
                  ← Back to Shop
                </Link>
              </div>
            </div>
          </div>

          <div className="row mt-5">
            <div className="col-lg-9 col-12">
              <ProductReviews productId={product._id} />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
