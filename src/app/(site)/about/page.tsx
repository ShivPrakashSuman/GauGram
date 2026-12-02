import Link from "next/link";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { BrandMark } from "@/components/ui/BrandMark";
import { AboutSection } from "@/components/home/AboutSection";
import { TeamSection } from "@/components/home/TeamSection";
import { FarmersSection } from "@/components/home/FarmersSection";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";
import { DownloadSection } from "@/components/home/DownloadSection";
import { getTestimonials, getTeamMembers, getPublicFarmers } from "@/lib/services/cms";
import { getProducts } from "@/lib/services/products";


// Reads live CMS/catalogue data from the API at request time, so it must not be prerendered at build.
export const dynamic = "force-dynamic";

export const metadata = { title: "About Us" };

export default async function AboutPage() {
  const [testimonials, team, farmers, productResult] = await Promise.all([
    getTestimonials().catch(() => []),
    getTeamMembers().catch(() => []),
    getPublicFarmers(8).catch(() => []),
    getProducts({ limit: 12 }).catch(() => ({ products: [] })),
  ]);

  return (
    <>
      <Breadcrumb title="About Us" />
      <section className="about-us-section about-us-page gg-about-page">
        <div className="gg-about-section__glow" aria-hidden="true" />
        <div className="container position-relative">
          <div className="row align-items-center gy-4">
            <div className="col-lg-6">
              <div className="gg-about-page__copy">
                <div className="gg-app-eyebrow">
                  <span className="gg-app-eyebrow__line" aria-hidden="true" />
                  <span className="gg-app-eyebrow__pill">
                    <BrandMark className="gg-app-eyebrow__mark" />
                    <span>ABOUT GAUGRAM</span>
                  </span>
                  <span className="gg-app-eyebrow__line" aria-hidden="true" />
                </div>

                <h1 className="gg-about-title mb-3">
                  Premium Dairy &amp; Bakery{" "}
                  <span className="gg-app-title__accent">
                    Since Day One.
                    <svg
                      viewBox="0 0 180 14"
                      fill="none"
                      className="gg-app-title__underline"
                      aria-hidden="true"
                    >
                      <path
                        d="M3 10C48 3 122 2 177 8"
                        stroke="currentColor"
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </h1>

                <p className="gg-about-desc mb-4">
                  GauGram is Kota&apos;s trusted source for farm-fresh A2 milk, artisan bakery, and premium sweets.
                  We source directly from local farmers and deliver within a 2KM radius for maximum freshness.
                </p>

                <Link href="/shop" className="gg-about-btn">
                  <span>EXPLORE OUR SHOP</span>
                  <i className="fa-solid fa-arrow-right" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="gg-about-story-card">
                <span className="gg-about-story-card__tag">Our Mission &amp; Promise</span>
                <p className="gg-about-story-card__lead">
                  Our mission is to bring pure, unadulterated dairy and handcrafted bakery to every household —
                  with transparent sourcing, fair farmer partnerships, and enterprise-grade quality control.
                </p>
                <ul className="gg-about-story-list">
                  <li>
                    <span className="gg-about-story-list__icon">
                      <i className="fa-solid fa-tractor" aria-hidden="true" />
                    </span>
                    <div>
                      <strong>Direct Farmer Sourcing</strong>
                      <span>Morning &amp; evening farm collection with transparent FAT/SNF testing.</span>
                    </div>
                  </li>
                  <li>
                    <span className="gg-about-story-list__icon">
                      <i className="fa-solid fa-shield-heart" aria-hidden="true" />
                    </span>
                    <div>
                      <strong>Zero Preservatives</strong>
                      <span>Fresh daily batches of paneer, ghee, breads, and traditional sweets.</span>
                    </div>
                  </li>
                  <li>
                    <span className="gg-about-story-list__icon">
                      <i className="fa-solid fa-truck-fast" aria-hidden="true" />
                    </span>
                    <div>
                      <strong>2KM Fresh Local Delivery</strong>
                      <span>Chilled dairy and warm bakery delivered straight to your doorstep.</span>
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
      <AboutSection />
      {farmers.length > 0 && <FarmersSection farmers={farmers} />}
      {team.length > 0 && <TeamSection members={team} />}
      {testimonials.length > 0 && <TestimonialsSection testimonials={testimonials} />}
      <DownloadSection products={productResult.products} />
    </>
  );
}
