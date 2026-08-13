"use client";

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

  return (
    <section className="testimonial-section bd-py-default">
      <div className="container">
        <div className="title-area">
          <div className="sub-title text-center wow fadeInUp">Best Foods</div>
          <h1 className="title wow fadeInUp">Testimonial</h1>
        </div>
        <div className="card-wrap text-center">
          <div className="row">
            <div className="col-md-offset-3 col-sm-12 col-md-9 col-lg-6 col-sm-offset-2 col-sm-8 mx-auto position-relative">
              <TemplateCarousel className="testimonial-slider" loop={testimonials.length > 1}>
                {testimonials.map((t) => {
                  const img = testimonialImage(t);
                  return (
                    <div key={t._id} className="testimonial-item">
                      {img ? (
                        <SafeImage
                          src={img}
                          alt={t.name}
                          width={80}
                          height={80}
                          className="rounded-circle mx-auto"
                          style={{ objectFit: "cover", width: 80, height: 80 }}
                        />
                      ) : (
                        <div
                          className="rounded-circle mx-auto bg-secondary d-flex align-items-center justify-content-center text-white"
                          style={{ width: 80, height: 80 }}
                        >
                          {t.name.charAt(0)}
                        </div>
                      )}
                      <h3 className="testimonial-name mt-3">{t.name}</h3>
                      {t.role && <p className="text-primary small mb-1">{t.role}</p>}
                      <p>{t.content}</p>
                      <span className="testimonial-rating" data-rating={t.rating || 5}>
                        {t.rating || 5}
                        <i className="fa fa-star ms-1" />
                      </span>
                    </div>
                  );
                })}
              </TemplateCarousel>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
