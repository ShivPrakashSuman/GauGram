/** Swiper loop needs more slides than visible; avoids console warnings. */
export function canEnableSwiperLoop(
  slideCount: number,
  slidesPerView: number | "auto" = 1,
  breakpoints?: Record<number, { slidesPerView?: number }>
): boolean {
  if (slideCount < 2) return false;

  const views = [
    typeof slidesPerView === "number" ? slidesPerView : 1,
    ...Object.values(breakpoints ?? {}).map((bp) => bp.slidesPerView ?? 1),
  ];
  const maxSlidesPerView = Math.max(...views);
  return slideCount > maxSlidesPerView * 2;
}
