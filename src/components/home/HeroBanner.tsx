"use client";

import Link from "next/link";
import { SafeImage } from "@/components/ui/SafeImage";
import { SectionEyebrow } from "@/components/ui/SectionHeading";
import { TemplateCarousel } from "@/components/ui/TemplateCarousel";
import type { BannerSlide } from "@/types";

interface HeroBannerProps {
  slides: BannerSlide[];
}

export function HeroBanner({ slides }: HeroBannerProps) {
  if (!slides.length) return null;

  return (
    <section id="banner-section" className="banner-wrapper overflow-hidden">
      <TemplateCarousel
        className="banner-slider swiper"
        loop={slides.length > 1}
        autoplay={slides.length > 1}
      >
        {slides.map((slide, i) => (
          <div key={i} className="banner-inner m-auto">
            <div className="container">
              <div className="row gy-5 gy-md-0 align-items-center">
                <div className="col-lg-6 col-md-6 col-12">
                  <div className="banner-content">
                    {slide.subTitle && (
                      <SectionEyebrow label={slide.subTitle} align="start" className="mb-3" />
                    )}
                    <h1 className="title wow fadeInUp">
                      {slide.title} <span className="text-primary">{slide.highlight}</span>
                    </h1>
                    <p className="wow fadeInUp">{slide.description}</p>
                    <Link href={slide.ctaLink || "/shop"} className="btn btn-primary">
                      {slide.ctaText || "ORDER NOW"} <i className="bi bi-arrow-right" />
                    </Link>
                  </div>
                </div>
                <div className="col-lg-6 col-md-6 col-12">
                  <div className="banner-media">
                    <SafeImage
                      src={slide.image || "/assets/images/main-slider/img1.png"}
                      alt={slide.title || "Banner"}
                      width={600}
                      height={500}
                      priority={i === 0}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </TemplateCarousel>
      <div className="banner-shape">
  
      </div>
    </section>
  );
}
