import Link from "next/link";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { getStoreLocations } from "@/lib/services/cms";
import type { StoreLocation } from "@/lib/services/cms";


// Reads live CMS/catalogue data from the API at request time, so it must not be prerendered at build.
export const dynamic = "force-dynamic";

export const metadata = { title: "Store Locator" };

const DEFAULT_STORE: StoreLocation = {
  _id: "default",
  name: "GauGram Dairy & Bakery",
  address: "New Kaithoon, Kota - Rajasthan 325001",
  phone: "+91-9057760469",
  openingHours: "Mon–Sat 10am–7pm, Sun 8am–1pm",
};

export default async function StoreLocatorPage() {
  let stores: StoreLocation[] = [];
  try {
    const data = await getStoreLocations();
    stores = Array.isArray(data) ? data : [];
  } catch {
    stores = [];
  }

  const list = stores.length ? stores : [DEFAULT_STORE];

  // Centre the map on the primary store's real coordinates rather than a fixed
  // town name, so adding or moving a branch moves the map with it.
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
                      {store.latitude && store.longitude && (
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
