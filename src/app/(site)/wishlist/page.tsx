"use client";



import Link from "next/link";

import { Breadcrumb } from "@/components/layout/Breadcrumb";

import { SafeImage } from "@/components/ui/SafeImage";

import { useWishlistStore } from "@/stores/wishlist-store";

import { useCartStore } from "@/stores/cart-store";

import { useMounted } from "@/hooks/useMounted";

import { formatPrice } from "@/lib/utils";

import { toast } from "sonner";



export default function WishlistPage() {

  const mounted = useMounted();

  const items = useWishlistStore((s) => s.items);

  const remove = useWishlistStore((s) => s.remove);

  const clear = useWishlistStore((s) => s.clear);

  const addItem = useCartStore((s) => s.addItem);



  function moveToCart(productId: string) {

    const product = items.find((p) => p._id === productId);

    if (!product) return;

    addItem({
      productId: product._id,
      name: product.name,
      price: product.salePrice ?? product.price,
      image: product.images?.[0],
      quantity: 1,
      gstPercent: product.gstPercent,
    });

    remove(productId);

    toast.success("Moved to cart");

  }



  return (

    <>

      <Breadcrumb title="Wishlist" />

      <section className="bd-py-default wishlist-page">

        <div className="container">

          <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">

            <div className="title-area text-start mb-0">

              <div className="sub-title">Saved items</div>

              <h2 className="title mb-0">My Wishlist</h2>

            </div>

            {mounted && items.length > 0 && (

              <button type="button" className="btn btn-primary btn-sm" onClick={clear}>

                Clear all

              </button>

            )}

          </div>

          {!mounted ? (

            <p className="text-center py-5">Loading...</p>

          ) : items.length === 0 ? (

            <div className="text-center py-5 empty-wishlist">

              <SafeImage

                src="/assets/images/media/empty_wishlist.png"

                alt=""

                width={120}

                height={120}

                className="opacity-50 mb-4 mx-auto"

              />

              <h4>Your wishlist is empty</h4>

              <p className="text-muted mb-4">Save products you love and order them anytime.</p>

              <Link href="/shop" className="btn btn-primary">

                Browse Shop <i className="bi bi-arrow-right ms-1" />

              </Link>

            </div>

          ) : (

            <div className="row gy-4">

              {items.map((p) => (

                <div key={p._id} className="col-md-6 col-lg-4">

                  <div className="wishlist-card dash-card-style p-3 h-100 d-flex flex-column border rounded">

                    <Link href={`/shop/${p._id}`} className="d-block mb-3">

                      <SafeImage

                        src={p.images?.[0] || "/assets/images/food-items/item1_1.png"}

                        alt={p.name}

                        width={280}

                        height={200}

                        className="w-100 rounded object-fit-cover"

                        style={{ objectFit: "cover" }}

                      />

                    </Link>

                    <h5 className="mb-1">

                      <Link href={`/shop/${p._id}`}>{p.name}</Link>

                    </h5>

                    <p className="text-primary fw-bold mb-3">

                      {formatPrice(p.salePrice ?? p.price)}

                    </p>

                    <div className="mt-auto d-flex gap-2 flex-wrap">

                      <button

                        type="button"

                        className="btn btn-primary btn-sm flex-grow-1"

                        onClick={() => moveToCart(p._id)}

                      >

                        Move to cart

                      </button>

                      <button

                        type="button"

                        className="btn-sm text-danger ms-auto p-1"

                        onClick={() => {

                          remove(p._id);

                          toast.success("Removed from wishlist");

                        }}

                      >

                        Remove

                      </button>

                    </div>

                  </div>

                </div>

              ))}

            </div>

          )}

        </div>

      </section>

    </>

  );

}

