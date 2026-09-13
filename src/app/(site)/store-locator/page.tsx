import Link from "next/link";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { getStoreLocations } from "@/lib/services/cms";
import type { StoreLocation } from "@/lib/services/cms";
import { getPublicSettings } from "@/lib/services/public-settings";
import { storeInfoFromSettings } from "@/lib/store-info";


// Reads live CMS/catalogue data from the API at request time, so it must not be prerendered at build.
export const dynamic = "force-dynamic";

export const metadata = { title: "Store Locator" };

export default async function StoreLocatorPage() {
  const [settings, branchData] = await Promise.all([
    getPublicSettings().catch(() => ({})),
    getStoreLocations().catch(() => []),
  ]);

  // The main store comes from Dashboard → Settings — the same values the
  // Contact page shows. StoreLocation records are additional branches only;
  // holding the main store in both places is what let the two pages disagree.
  const info = storeInfoFromSettings(settings);
  const primary: StoreLocation = {
    _id: "primary",
    name: info.name,
    address: info.address,
    phone: info.phone,
    openingHours: info.hours,
    latitude: info.latitude,
    longitude: info.longitude,
  };

  const branches = Array.isArray(branchData) ? branchData : [];
  const list: StoreLocation[] = [primary, ...branches];

  // Centre the map on the main store, falling back to the first branch that has
  // coordinates, then to a text search of the address.
  const pin = list.find((s) => s.latitude != null && s.longitude != null);
  const mapQuery = pin
    ? `${pin.latitude},${pin.longitude}`
    : encodeURIComponent(list[0]?.address || 'Kaithoon, Kota');

  return (
    <>
      <Breadcrumb title="Store Locator" />
      <section className="bd-py-default1 pb-0">
        <div className="container">
          <div className="row gy-4">
            {list.map((store) => (
              <div key={store._id} className="col-md-6">
                <aside className="widget widget-contact h-100">
                  <div className="contact-area justify-content-start">
                    <div className="contact-icon">
                      <i className="fa fa-location-dot" />
                    </div>
                    <div className="icon-content">
                      <h5>{store.name}</h5>
                      {store.address && <p className="mb-2">{store.address}</p>}
                      {store.phone && (
                        <a href={`tel:${store.phone.replace(/\s/g, "")}`} className="contact-info d-block mb-1">
                          {store.phone}
                        </a>
                      )}
                      {store.openingHours && (
                        <p className="text-primary mb-0">{store.openingHours}</p>
                      )}
                      {store.latitude != null && store.longitude != null && (
                        <a
                          href={`https://www.google.com/maps?q=${store.latitude},${store.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-primary btn-sm mt-3"
                        >
                          Get Directions
                        </a>
                      )}
                    </div>
                  </div>
                </aside>
              </div>
            ))}
            <div className="col-md-6">
              <aside className="widget widget-contact h-100">
                <div className="contact-area justify-content-start">
                  <div className="contact-icon">
                    <i className="fa fa-user" />
                  </div>
                  <div className="icon-content">
                    <h5>Franchise Opportunities</h5>
                    <p className="mb-2">Interested in opening a GauGram store? Contact us for franchise opportunities.</p>
                    <a href="mailto:gaugram@gmail.com" className="btn btn-primary btn-sm">
                      Contact Franchise Team
                    </a>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </div>
      </section>
      <section className="map-section bd-py-default1">
        <div className="container">
          <div className="mapouter">
            <div className="gmap_canvas">
              <iframe
                title="GauGram store map"
                width="100%"
                height="450"
                id="gmap_canvas"
                src={`https://maps.google.com/maps?q=${mapQuery}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
          <p className="text-center mt-4">
            <Link href="/contact" className="btn btn-primary">
              Contact Us
            </Link>
          </p>
        </div>
      </section>
    </>
  );
}
