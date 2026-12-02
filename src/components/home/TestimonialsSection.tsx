"use client";

import { AccentUnderlineSvg, SectionEyebrow } from "@/components/ui/SectionHeading";
import { SafeImage } from "@/components/ui/SafeImage";
import { TemplateCarousel } from "@/components/ui/TemplateCarousel";
import type { Testimonial } from "@/types";

interface TestimonialsSectionProps {
  testimonials: Testimonial[];
}

function testimonialImage(t: Testimonial): string | undefined {
  if (t.image) return t.image;
  const raw = t as Testimonial & { avatar?: { url?: string } };
  return raw.avatar?.url;
}

export function TestimonialsSection({ testimonials }: TestimonialsSectionProps) {
  if (!testimonials.length) return null;

  const avg =
    testimonials.reduce((sum, t) => sum + (Number(t.rating) || 5), 0) /
    testimonials.length;
  const avgLabel = avg.toFixed(1);

  return (
    <section className="gg-testi-section">
      <div className="gg-testi-section__glow" aria-hidden="true" />

      <div className="container position-relative">
        <div className="gg-testi-head">
          <SectionEyebrow label="CUSTOMER STORIES" />

          <h2 className="gg-testi-title">
            Loved by families{" "}
            <span className="gg-app-title__accent">
              near you.
              <AccentUnderlineSvg />
            </span>
          </h2>

          <div className="gg-testi-summary">
            <span className="gg-testi-summary__stars" aria-hidden="true">
              <i className="fa-solid fa-star" />
              <i className="fa-solid fa-star" />
              <i className="fa-solid fa-star" />
              <i className="fa-solid fa-star" />
              <i className="fa-solid fa-star" />
            </span>
            <strong>{avgLabel} / 5</strong>
            <span>&bull; {testimonials.length} verified reviews</span>
          </div>
        </div>

        <div className="gg-testi-wrap">
          <TemplateCarousel
            className="gg-testi-slider"
            slidesPerView={1}
            spaceBetween={22}
            pagination
            loop={testimonials.length > 3}
            breakpoints={{
              768: { slidesPerView: Math.min(2, testimonials.length), spaceBetween: 22 },
              1200: { slidesPerView: Math.min(3, testimonials.length), spaceBetween: 24 },
            }}
          >
            {testimonials.map((t) => {
              const img = testimonialImage(t);
              const rating = Math.min(5, Math.max(1, Math.round(Number(t.rating) || 5)));
              return (
                <article key={t._id} className="gg-testi-card">
                  <div className="gg-testi-card__top">
                    <div
                      className="gg-testi-card__stars"
                      aria-label={`Rated ${rating} out of 5`}
                    >
                      {Array.from({ length: 5 }, (_, idx) => (
                        <i
                          key={idx}
                          className={
                            idx < rating
                              ? "fa-solid fa-star"
                              : "fa-regular fa-star is-dim"
                          }
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <span className="gg-testi-card__quote" aria-hidden="true">
                      <i className="fa-solid fa-quote-right" />
                    </span>
                  </div>

                  <p className="gg-testi-card__text">&ldquo;{t.content}&rdquo;</p>

                  <div className="gg-testi-card__author">
                    {img ? (
                      <SafeImage
                        src={img}
                        alt={t.name}
                        width={48}
                        height={48}
                        sizes="48px"
                        className="gg-testi-card__avatar"
                        style={{ objectFit: "cover", width: 48, height: 48 }}
                      />
                    ) : (
                      <div className="gg-testi-card__avatar gg-testi-card__avatar--initials">
                        {t.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="gg-testi-card__meta">
                      <h3 className="gg-testi-card__name">{t.name}</h3>
                      <p className="gg-testi-card__role">
                        <i className="fa-solid fa-circle-check" aria-hidden="true" />
                        <span>{t.role || "Verified Customer"}</span>
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </TemplateCarousel>
        </div>
      </div>
    </section>
  );
}
