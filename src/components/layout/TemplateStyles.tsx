export function TemplateStyles() {
  // Scoped to storefront, auth, and 404 routes (excluded from /dashboard/*).
  // Removed unused owl.carousel.min.css and duplicate swiper-bundle.min.css
  // (TemplateCarousel.tsx already bundles swiper/css + navigation + pagination).
  const sheets = [
    "/assets/css/animate.min.css",
    "/assets/vendor/bootstrap/css/bootstrap.min.css",
    "/assets/icone/fontawesome/css/all.min.css",
    "/assets/css/default.css",
    "/assets/css/styles.css",
    "/assets/css/responsive.css",
  ];

  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        href="https://fonts.googleapis.com/css2?family=Lobster&family=Outfit:wght@600;700;800&family=Poppins:wght@300;400;500;600;700&display=swap"
        rel="stylesheet"
        precedence="default"
      />
      {sheets.map((href) => (
        <link key={href} rel="stylesheet" href={href} precedence="default" />
      ))}
    </>
  );
}
