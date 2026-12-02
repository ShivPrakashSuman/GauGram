import { BrandMark } from "@/components/ui/BrandMark";
import { getHomepageSettings, parseAppDownload } from "@/lib/services/cms";
import type { Product } from "@/types";
import {
  AppPhoneMockups,
  DownloadStoreButtons,
} from "./DownloadAppInteractive";

interface DownloadSectionProps {
  products?: Product[];
}

export async function DownloadSection({ products = [] }: DownloadSectionProps) {
  const app = parseAppDownload(
    (await getHomepageSettings()) as Record<string, unknown>
  );

  if (app.enabled === false) return null;

  const badge = app.badge?.trim() || "GAUGRAM ON THE GO";
  const rawTitle = app.title?.trim();
  const description =
    app.description?.trim() ||
    "Order farm-fresh dairy, bakery favourites and traditional sweets anytime.";
  const playStoreUrl = app.playStoreUrl?.trim();
  const appStoreUrl = app.appStoreUrl?.trim();

  return (
    <section id="download-app" className="gg-app-section">
      <div className="gg-app-section__glow" aria-hidden="true" />
      <div className="gg-app-section__wave" aria-hidden="true" />

      <div className="container position-relative">
        <div className="row align-items-center gy-5">
          {/* Left Column: Brand Pill, Headline, Store Buttons, Features */}
          <div className="col-lg-6">
            <div className="gg-app-copy">
              <div className="gg-app-eyebrow">
                <span className="gg-app-eyebrow__line" aria-hidden="true" />
                <span className="gg-app-eyebrow__pill">
                  <BrandMark className="gg-app-eyebrow__mark" />
                  <span>{badge}</span>
                </span>
                <span className="gg-app-eyebrow__line" aria-hidden="true" />
              </div>

              {rawTitle ? (
                <h2 className="gg-app-title">{rawTitle}</h2>
              ) : (
                <h2 className="gg-app-title">
                  Fresh goodness.
                  <br />
                  Just a{" "}
                  <span className="gg-app-title__accent">
                    tap away.
                    <svg
                      viewBox="0 0 180 14"
                      fill="none"
                      className="gg-app-title__underline"
                      aria-hidden="true"
                    >
                      <path
                        d="M3 10C48 3 122 2 177 8"
                        stroke="currentColor"
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </h2>
              )}

              <p className="gg-app-desc">{description}</p>

              <DownloadStoreButtons
                playStoreUrl={playStoreUrl}
                appStoreUrl={appStoreUrl}
              />

              <div className="gg-app-features">
                <div className="gg-app-feature">
                  <span className="gg-app-feature__icon">
                    <i className="fa-solid fa-motorcycle" aria-hidden="true" />
                  </span>
                  <span className="gg-app-feature__label">
                    Easy &amp; quick ordering
                  </span>
                </div>
                <div className="gg-app-feature">
                  <span className="gg-app-feature__icon">
                    <i className="fa-solid fa-leaf" aria-hidden="true" />
                  </span>
                  <span className="gg-app-feature__label">
                    Fresh local delivery
                  </span>
                </div>
                <div className="gg-app-feature">
                  <span className="gg-app-feature__icon">
                    <i className="fa-regular fa-heart" aria-hidden="true" />
                  </span>
                  <span className="gg-app-feature__label">
                    Your favourites, anytime
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Dual Mobile Mockups */}
          <div className="col-lg-6">
            <AppPhoneMockups products={products} />
          </div>
        </div>
      </div>
    </section>
  );
}
