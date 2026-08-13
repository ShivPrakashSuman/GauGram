import { SafeImage } from "@/components/ui/SafeImage";
import Link from "next/link";
import { getHomepageSettings, parseHomepageOffers } from "@/lib/services/cms";

const DEFAULT_BG = "/assets/images/banner/offer/bg-img.jpg";
const DEFAULT_PRODUCT = "/assets/images/banner/offer/img1.png";
const DEFAULT_SHAPE = "/assets/images/banner/offer/offer1.webp";

export async function OfferSection() {
  const homepage = (await getHomepageSettings()) as Record<string, unknown>;
  const offers = parseHomepageOffers(homepage);
  if (!offers.length) return null;

  return (
    <section className="offer-section">
      <div className="container">
        <div className="row gy-3 gx-2 gx-lg-4">
          {offers.slice(0, 3).map((offer, i) => (
            <div key={i} className="col-12 col-md-6 col-lg-4">
              <div
                className="offer-card style1"
                style={{
                  backgroundImage: `url('${offer.backgroundImage || DEFAULT_BG}')`,
                }}
              >
                <div className="offer-content">
                  {offer.subtitle && <h6>{offer.subtitle}</h6>}
                  {offer.title && <h3>{offer.title}</h3>}
                  {offer.description && <p>{offer.description}</p>}
                  <Link className="btn btn-primary" href={offer.buttonLink || "/shop"}>
                    {offer.buttonText || "ORDER NOW"} <i className="bi bi-arrow-right" />
                  </Link>
                </div>
                <div className="offer-img position-relative">
                  <SafeImage
                    src={offer.productImage || DEFAULT_PRODUCT}
                    alt=""
                    width={250}
                    height={200}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
