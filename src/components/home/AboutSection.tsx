import Link from "next/link";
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

  return (
    <section className="about-us-section about-us-home">
      <div className="about-wrapper">
        {/*
          These four decorative shapes are 3.3 MB of PNG between them, and
          `d-none d-lg-block` hides them below 992px — but `display: none` does
          not stop an <img> from downloading, so every phone paid for artwork it
          never showed. `loading="lazy"` is what actually skips them: a hidden
          image never enters the viewport, so the request is never made, and on
          desktop it waits until the section is scrolled to. Sizes are left
          alone — the layout relies on their intrinsic dimensions.
        */}
        <div className="shape1 d-none d-lg-block">
          <img src="/assets/images/about/aboutShape1_1.png" alt="" loading="lazy" decoding="async" />
        </div>
        <div className="shape2 d-none d-lg-block">
          <img className="circle360" src="/assets/images/about/aboutShape1_2.png" alt="" loading="lazy" decoding="async" />
        </div>
        <div className="shape3 d-none d-lg-block">
          <img src="/assets/images/about/aboutShape1_3.png" alt="" loading="lazy" decoding="async" />
        </div>
        <div className="shape4 d-none d-lg-block">
          <img className="circle360" src="/assets/images/about/aboutShape1_4.png" alt="" loading="lazy" decoding="async" />
        </div>
        <div className="container">
          <div className="title-area">
            <div className="sub-title text-center wow fadeInUp">{about.subtitle}</div>
            <h1 className="title wow fadeInUp">{about.title}</h1>
            <p className="decs wow fadeInUp">{about.description}</p>
            <Link href={about.buttonLink} className="btn btn-primary">
              {about.buttonText} <i className="bi bi-arrow-right" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
