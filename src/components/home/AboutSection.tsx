import Link from "next/link";
import { AccentUnderlineSvg, SectionEyebrow, splitAccentTitle } from "@/components/ui/SectionHeading";
import { getHomepageSettings, parseHomepageAbout } from "@/lib/services/cms";

// Editable from the homepage CMS section; the copy below is what shows until
// someone sets it.
const FALLBACK = {
  subtitle: "About US",
  title: "Variety of flavours from every cuisine",
  description:
    "GauGram brings you farm-fresh dairy and artisan bakery — pure A2 milk, handcrafted bread, and premium sweets delivered within 2KM.",
  buttonText: "READ MORE",
  buttonLink: "/about",
};

export async function AboutSection() {
  const cms = parseHomepageAbout((await getHomepageSettings()) as Record<string, unknown>);
  const about = { ...FALLBACK, ...Object.fromEntries(Object.entries(cms).filter(([, v]) => v)) };
  const { lead, accent } = splitAccentTitle(about.title, 2);

  return (
    <section className="about-us-section about-us-home gg-about-section">
      <div className="gg-about-section__glow" aria-hidden="true" />
      <div className="gg-about-section__glow gg-about-section__glow--left" aria-hidden="true" />

      <div className="about-wrapper">
        {/*
          These four decorative shapes are hidden below 992px; `loading="lazy"`
          prevents mobile browsers from downloading hidden desktop artwork.
        */}
        <div className="shape1 d-none d-lg-block" aria-hidden="true">
          <img
            src="/assets/images/about/aboutShape1_1.webp"
            alt=""
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className="shape2 d-none d-lg-block" aria-hidden="true">
          <img
            className="circle360"
            src="/assets/images/about/aboutShape1_2.webp"
            alt=""
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className="shape3 d-none d-lg-block" aria-hidden="true">
          <img
            src="/assets/images/about/aboutShape1_3.webp"
            alt=""
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className="shape4 d-none d-lg-block" aria-hidden="true">
          <img
            className="circle360"
            src="/assets/images/about/aboutShape1_4.webp"
            alt=""
            loading="lazy"
            decoding="async"
          />
        </div>

        <div className="container position-relative">
          <div className="gg-about-card wow fadeInUp">
            <SectionEyebrow label={about.subtitle} />

            <h2 className="gg-about-title">
              {lead}
              <span className="gg-app-title__accent">
                {accent}
                <AccentUnderlineSvg />
              </span>
            </h2>

            <p className="gg-about-desc">{about.description}</p>

            <div className="gg-about-pillars" aria-label="GauGram quality promises">
              <span>
                <i className="fa-solid fa-droplet" aria-hidden="true" />
                Pure A2 Milk
              </span>
              <span>
                <i className="fa-solid fa-bread-slice" aria-hidden="true" />
                Artisan Bakery
              </span>
              <span>
                <i className="fa-solid fa-bolt" aria-hidden="true" />
                2KM Express Delivery
              </span>
            </div>

            <Link href={about.buttonLink} className="gg-about-btn">
              <span>{about.buttonText}</span>
              <i className="fa-solid fa-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
