"use client";

import { useEffect, useMemo, useRef } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Navigation, Pagination } from "swiper/modules";
import type { Swiper as SwiperType } from "swiper";
import { useMounted } from "@/hooks/useMounted";
import { canEnableSwiperLoop } from "@/lib/swiper-utils";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

interface TemplateCarouselProps {
  className?: string;
  wrapperClass?: string;
  slidesPerView?: number | "auto";
  spaceBetween?: number;
  loop?: boolean;
  autoplay?: boolean;
  pagination?: boolean;
  breakpoints?: Record<number, { slidesPerView?: number; spaceBetween?: number }>;
  children: React.ReactNode[];
}

export function TemplateCarousel({
  className = "",
  wrapperClass = "",
  slidesPerView = 1,
  spaceBetween = 20,
  loop = true,
  autoplay = true,
  pagination = false,
  breakpoints,
  children,
}: TemplateCarouselProps) {
  const mounted = useMounted();
  const swiperRef = useRef<SwiperType | null>(null);
  const slides = useMemo(() => children.filter(Boolean), [children]);
  const slideCount = slides.length;

  const enableLoop = useMemo(
    () => loop && canEnableSwiperLoop(slideCount, slidesPerView, breakpoints),
    [loop, slideCount, slidesPerView, breakpoints]
  );

  const enableRewind = !enableLoop && slideCount > 1;

  useEffect(() => {
    if (mounted) swiperRef.current?.update();
  }, [mounted, slideCount, enableLoop]);

  if (!slideCount) return null;

  if (!mounted) {
    return (
      <div className={`${className} overflow-hidden`}>
        <div className={wrapperClass}>{slides[0]}</div>
      </div>
    );
  }

  return (
    <Swiper
      className={`${className} overflow-hidden`}
      wrapperClass={wrapperClass}
      modules={[Autoplay, Navigation, Pagination]}
      slidesPerView={slidesPerView}
      spaceBetween={spaceBetween}
      loop={enableLoop}
      rewind={enableRewind}
      pagination={pagination && slideCount > 1 ? { clickable: true } : false}
      watchOverflow
      observer
      observeParents
      autoplay={
        autoplay && slideCount > 1
          ? { delay: 4000, disableOnInteraction: false }
          : false
      }
      breakpoints={breakpoints}
      onSwiper={(s) => {
        swiperRef.current = s;
      }}
    >
      {slides.map((child, i) => (
        <SwiperSlide key={`slide-${i}`}>{child}</SwiperSlide>
      ))}
    </Swiper>
  );
}
