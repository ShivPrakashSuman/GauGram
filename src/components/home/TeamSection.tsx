"use client";

import { SafeImage } from "@/components/ui/SafeImage";
import { TemplateCarousel } from "@/components/ui/TemplateCarousel";
import { PersonSocialLinks } from "@/components/layout/PersonSocialLinks";
import type { SocialLinks } from "@/types/social";
import type { TeamMemberApi } from "@/lib/services/cms";

interface TeamSectionProps {
  members: TeamMemberApi[];
}

export function TeamSection({ members }: TeamSectionProps) {
  if (!members.length) return null;

  return (
    <section className="team-section bd-py-default">
      <div className="container">
        <div className="title-area">
          <div className="sub-title text-center wow fadeInUp">Best Team</div>
          <h1 className="title wow fadeInUp">Our Teams</h1>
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
            {members.map((member, i) => {
              const name = member.user?.name ?? "Team member";
              const role = member.designation ?? "";
              const image =
                member.avatar?.url ??
                member.user?.avatar ??
                "/assets/images/teams/team-1.png";
                // const socialLinks = (member as { socialLinks?: SocialLinks }).socialLinks;
              return (
                <div key={member._id} className={`team-items box-hover ${i === 1 ? "active" : ""}`}>
                  <div className="bd-team-img">
                    <SafeImage src={image} alt={name} width={280} height={320} />
                  </div>
                  <div className="bd-team-content">
                    <h3 className="team-title">{name}</h3>
                    <p className="team-desc">{role}</p>
                    <div className="social-icon">
                      <span className="plus-btn">
                        <i className="fa-solid fa-paperclip" />
                      </span>
                      <PersonSocialLinks
                        links={(member as { socialLinks?: SocialLinks }).socialLinks}
                        listClassName="d-flex gap-2 list-unstyled justify-content-center mb-0"
                        />
                    </div>
                  </div>
                  <div className="fire">
                    <img src="/assets/images/fire.png" alt="" />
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
