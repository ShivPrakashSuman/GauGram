"use client";

import { SafeImage } from "@/components/ui/SafeImage";
import { TemplateCarousel } from "@/components/ui/TemplateCarousel";
import type { PublicFarmer } from "@/lib/services/cms";
import { PersonSocialLinks } from "@/components/layout/PersonSocialLinks";
import type { SocialLinks } from "@/types/social";

interface FarmersSectionProps {
  farmers: PublicFarmer[];
}

export function FarmersSection({ farmers }: FarmersSectionProps) {
  if (!farmers.length) return null;

  return (
    <section className="team-section bd-py-default farmer-section">
      <div className="container">
        <div className="title-area">
          <div className="sub-title text-center wow fadeInUp">Our Farmers</div>
          <h1 className="title wow fadeInUp">Partner Farmers</h1>
        </div>
        <div className="card-wrap mt-3 mt-md-4 mt-lg-5">
          <TemplateCarousel
            className="team-slider"
            slidesPerView={1}
            breakpoints={{
              576: { slidesPerView: 2 },
              992: { slidesPerView: 3 },
              1200: { slidesPerView: 4 },
            }}
          >
            {farmers.map((farmer, i) => {
              const image =
                farmer.avatar?.url ?? "/assets/images/teams/team-1.png";
              return (
                <div key={farmer._id} className={`team-items box-hover ${i === 1 ? "active" : ""}`}>
                  <div className="bd-team-img">
                    <SafeImage src={image} alt={farmer.name} width={280} height={320} />
                  </div>
                  <div className="bd-team-content">
                    <h3 className="team-title">{farmer.name}</h3>
                    <p className="team-desc">{farmer.village || "Local dairy partner"}</p>
                    <PersonSocialLinks
                      links={(farmer as PublicFarmer & { socialLinks?: SocialLinks }).socialLinks}
                      listClassName="d-flex gap-2 list-unstyled justify-content-center mb-0 mt-2"
                    />
                  </div>
                </div>
              );
            })}
          </TemplateCarousel>
        </div>
      </div>
    </section>
  );
}
