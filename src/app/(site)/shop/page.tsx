import { Suspense } from "react";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { ShopView } from "@/components/shop/ShopView";

export const metadata = { title: "Shop" };

export default function ShopPage() {
  return (
    <>
      <Breadcrumb title="Shop" />
      <Suspense
        fallback={
          <div className="container py-5 text-center">
            <div className="spinner-border text-primary" role="status" />
          </div>
        }
      >
        <ShopView />
      </Suspense>
    </>
  );
}
