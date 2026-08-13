export function TemplateStyles() {
  const sheets = [
    "/assets/css/animate.min.css",
    "/assets/vendor/bootstrap/css/bootstrap.min.css",
    "/assets/icone/fontawesome/css/all.min.css",
    "/assets/vendor/OwlCarousel/owl.carousel.min.css",
    "/assets/vendor/swiper/swiper-bundle.min.css",
    "/assets/css/default.css",
    "/assets/css/styles.css",
    "/assets/css/responsive.css",
  ];

  return (
    <>
      {/* Favicon */}
      <link rel="icon" type="image/png" href="/assets/images/favicon.ico" />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        href="https://fonts.googleapis.com/css2?family=Lobster&family=Poppins:wght@300;400;500;600;700&display=swap"
        rel="stylesheet"
      />
      {sheets.map((href) => (
        <link key={href} rel="stylesheet" href={href} />
      ))}
    </>
  );
}
