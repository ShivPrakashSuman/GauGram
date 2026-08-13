import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { AboutSection } from "@/components/home/AboutSection";
import { TeamSection } from "@/components/home/TeamSection";
import { FarmersSection } from "@/components/home/FarmersSection";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";
import { getTestimonials, getTeamMembers, getPublicFarmers } from "@/lib/services/cms";


// Reads live CMS/catalogue data from the API at request time, so it must not be prerendered at build.
export const dynamic = "force-dynamic";

export const metadata = { title: "About Us" };

export default async function AboutPage() {
  const [testimonials, team, farmers] = await Promise.all([
    getTestimonials().catch(() => []),
    getTeamMembers().catch(() => []),
    getPublicFarmers(8).catch(() => []),
  ]);

  return (
    <>
      <Breadcrumb title="About Us" />
      <section className="about-us-section bd-py-default about-us-page">
        <div className="container">
          <div className="row align-items-center gy-4">
            <div className="col-lg-6">
              <div className="title-area text-start">
                <div className="sub-title wow fadeInUp">About GauGram</div>
                <h1 className="title wow fadeInUp">Premium Dairy & Bakery Since Day One</h1>
                <p>
                  GauGram is Kota&apos;s trusted source for farm-fresh A2 milk, artisan bakery, and premium sweets.
                  We source directly from local farmers and deliver within a 2KM radius for maximum freshness.
                </p>
              </div>
            </div>
            <div className="col-lg-6">
              <p>
                Our mission is to bring pure, unadulterated dairy and handcrafted bakery to every household —
                with transparent sourcing, fair farmer partnerships, and enterprise-grade quality control.
              </p>
            </div>
          </div>
        </div>
      </section>
      <AboutSection />
      {farmers.length > 0 && <FarmersSection farmers={farmers} />}
      {team.length > 0 && <TeamSection members={team} />}
      {testimonials.length > 0 && <TestimonialsSection testimonials={testimonials} />}
    </>
  );
}
