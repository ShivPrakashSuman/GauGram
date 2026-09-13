"use client";

import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { useState } from "react";
import { toast } from "sonner";
import { submitContactForm } from "@/lib/services/public-settings";
import { usePublicSettings } from "@/contexts/public-settings-context";
import { storeInfoFromSettings, FALLBACK_COORDS } from "@/lib/store-info";


// Reads live CMS/catalogue data from the API at request time, so it must not be prerendered at build.
export const dynamic = "force-dynamic";

export default function ContactPage() {
  // The layout already resolved these on the server, so the real address shows
  // on first paint rather than after a second round trip.
  const { settings } = usePublicSettings();
  const [loading, setLoading] = useState(false);

  // Shared with the Store Locator page so the two can never disagree.
  const store = storeInfoFromSettings(settings);
  const address = store.address;
  const phone = store.phone;
  const email = store.email;
  const hours = store.hours;
  const lat = store.latitude ?? FALLBACK_COORDS.latitude;
  const lng = store.longitude ?? FALLBACK_COORDS.longitude;

  const socials = [
    { key: "facebook_url", icon: "fa-brands fa-facebook-f" },
    { key: "instagram_url", icon: "fa-brands fa-instagram" },
    { key: "twitter_url", icon: "fa-brands fa-twitter" },
    { key: "youtube_url", icon: "fa-brands fa-youtube" },
    { key: "linkedin_url", icon: "fa-brands fa-linkedin-in" },
    { key: "whatsapp_url", icon: "fa-brands fa-whatsapp" },
  ].filter((s) => settings[s.key]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setLoading(true);
    try {
      await submitContactForm({
        name: String(fd.get("name")),
        email: String(fd.get("email") || ""),
        phone: String(fd.get("phone") || ""),
        subject: String(fd.get("subject") || ""),
        message: String(fd.get("message")),
      });
      toast.success("Message sent! We will contact you soon.");
      e.currentTarget.reset();
    } catch {
      toast.error("Could not send message. Please call us directly.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Breadcrumb title="Contact Us" />
      <section className="contact-section bd-py-default">
        <div className="container">
          <div className="row gy-5">
            <div className="col-lg-4">
              <div className="row g-3">
                <div className="col-12">
                  <div className="widget">
                    <div className="contact-area justify-content-start">
                      <div className="contact-icon fs-4">
                        <i className="fa fa-location-dot" />
                      </div>
                      <div>
                        <h5 className="mb-1">Address</h5>
                        <span>{address}</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="col-12">
                  <div className="widget">
                    <div className="contact-area justify-content-start">
                      <div className="contact-icon fs-4">
                        <i className="fa fa-phone" />
                      </div>
                      <div>
                        <h5 className="mb-1">Phone</h5>
                        <a href={`tel:${phone.replace(/\s/g, "")}`}>{phone}</a>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="col-12">
                  <div className="widget">
                    <div className="contact-area justify-content-start">
                      <div className="contact-icon fs-4">
                        <i className="fa fa-envelope" />
                      </div>
                      <div>
                        <h5 className="mb-1">Email</h5>
                        <a href={`mailto:${email}`}>{email}</a>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="col-12">
                  <div className="widget">
                    <h5 className="mb-2">Business hours</h5>
                    <p className="mb-0">{hours}</p>
                    {socials.length > 0 && (
                      <ul className="d-flex gap-3 mt-3 mb-0 list-unstyled">
                        {socials.map((s) => (
                          <li key={s.key}>
                            <a
                              href={String(settings[s.key])}
                              target="_blank"
                              rel="noreferrer"
                              className="text-primary fs-5"
                            >
                              <i className={s.icon} />
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="col-lg-8">
              <div className="p-3 p-md-4 contact-inner">
                <h3 className="mb-4 text-primary">Send us a message</h3>
                <form onSubmit={handleSubmit} className="subscription-form">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <input className="form-control" name="name" placeholder="Your name *" required />
                    </div>
                    <div className="col-md-6">
                      <input className="form-control" type="email" name="email" placeholder="Email" />
                    </div>
                    <div className="col-md-6">
                      <input className="form-control" name="phone" placeholder="Phone" />
                    </div>
                    <div className="col-md-6">
                      <input className="form-control" name="subject" placeholder="Subject" required />
                    </div>
                    <div className="col-12">
                      <textarea
                        className="form-control"
                        name="message"
                        rows={5}
                        placeholder="Your message *"
                        required
                      />
                    </div>
                    <div className="col-12">
                      <button type="submit" className="btn btn-primary px-5" disabled={loading}>
                        {loading ? "Sending…" : "Send message"}
                      </button>
                    </div>
                  </div>
                </form>
              </div>
              <div className="mt-4 rounded overflow-hidden border">
                <iframe
                  title="Store location"
                  width="100%"
                  height="280"
                  style={{ border: 0 }}
                  loading="lazy"
                  src={`https://maps.google.com/maps?q=${lat},${lng}&z=14&output=embed`}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="help-section bd-py-default">
        <div className="container text-center">
          <h2 className="title mb-3">Need help with an order?</h2>
          <p className="mb-4">Track your order or browse our FAQ for quick answers.</p>
          <div className="d-flex flex-wrap gap-3 justify-content-center">
            <a href="/track-order" className="btn"> Track order</a>
            <a href="/faq" className="btn">View FAQ</a>
          </div>
        </div>
      </section>
    </>
  );
}
