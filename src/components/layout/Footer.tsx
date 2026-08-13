"use client";

import Link from "next/link";
import { FooterYear } from "./FooterYear";
import {
  settingStr,
  socialLinksFromSettings,
  usePublicSettings,
} from "@/contexts/public-settings-context";

export function Footer() {
  const { settings } = usePublicSettings();
  const address =
    settingStr(settings, "company_address", "Kaithoon Kota Rajasthan (325001)");
  const email = settingStr(settings, "support_email", "info@gaugram.com");
  const phone = settingStr(settings, "support_phone", "+91-9057760469");
  const hours = settingStr(settings, "business_hours", "Monday – Saturday: 10am – 7pm");
  const footerText = settingStr(
    settings,
    "footer_text",
    "Premium dairy & bakery — fresh milk, artisan bread, and farm-to-table goodness delivered within 2KM of our store."
  );
  const socials = socialLinksFromSettings(settings);

  return (
    <>
      <footer id="footer-section" className="footer-section footer-one">
        <div className="footer-above">
          <div className="container">
            <div className="row gy-3 above-box line_animate">
              <div className="col-12 col-md-4">
                <aside className="widget widget-contact">
                  <div className="contact-area">
                    <div className="contact-icon"><i className="fa fa-location-dot" /></div>
                    <div className="icon-content">
                      <h5>Address</h5>
                      <span className="title">{address}</span>
                    </div>
                  </div>
                </aside>
              </div>
              <div className="col-12 col-md-4">
                <aside className="widget widget-contact">
                  <div className="contact-area">
                    <div className="contact-icon"><i className="fa fa-envelope" /></div>
                    <div className="icon-content">
                      <h5>Email Us</h5>
                      <a href={`mailto:${email}`} className="contact-info">
                        <span className="title">{email}</span>
                      </a>
                    </div>
                  </div>
                </aside>
              </div>
              <div className="col-12 col-md-4">
                <aside className="widget widget-contact">
                  <div className="contact-area">
                    <div className="contact-icon"><i className="fa fa-phone" /></div>
                    <div className="icon-content">
                      <h5>Call Emergency</h5>
                      <a href={`tel:${phone.replace(/\s/g, "")}`} className="contact-info">
                        <span className="title">{phone}</span>
                      </a>
                    </div>
                  </div>
                </aside>
              </div>
            </div>
          </div>
        </div>

        <div className="footer-widget-area mb-5">
          <div className="container">
            <div className="row gy-3 justify-content-between">
              <div className="col-md-6 col-xl-3">
                <div className="footer-widget">
                  <h3 className="widget_title">About GauGram</h3>
                  <div className="bd-widget-about">
                    <p className="about-text">{footerText}</p>
                    <div className="bd-social">
                      {socials.map((s) => (
                        <a key={s.key} href={s.url} target="_blank" rel="noreferrer">
                          <i className={s.icon} />
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              <div className="col-md-6 col-xl-auto">
                <div className="footer-widget">
                  <h3 className="widget_title">Useful Links</h3>
                  <div className="widget-content">
                    <ul className="menu">
                      <li className="menu-item"><Link href="/about">About</Link></li>
                      <li className="menu-item"><Link href="/shop">Shop</Link></li>
                      <li className="menu-item"><Link href="/blog">Blog</Link></li>
                      <li className="menu-item"><Link href="/contact">Contact</Link></li>
                      <li className="menu-item"><Link href="/faq">FAQ</Link></li>
                    </ul>
                  </div>
                </div>
              </div>
              <div className="col-md-6 col-xl-auto">
                <div className="footer-widget">
                  <h3 className="widget_title">Our Menu</h3>
                  <div className="widget-content">
                    <ul className="menu">
                      <li className="menu-item"><Link href="/shop?type=dairy">Dairy</Link></li>
                      <li className="menu-item"><Link href="/shop?type=bakery">Bakery</Link></li>
                      <li className="menu-item"><Link href="/shop">Fresh Products</Link></li>
                      <li className="menu-item"><Link href="/shop">Sweets</Link></li>
                    </ul>
                  </div>
                </div>
              </div>
              <div className="col-md-6 col-xl-auto">
                <div className="footer-widget">
                  <h3 className="widget_title">Contact Us</h3>
                  <div className="widget-content">
                    <p className="mb-0">{hours}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="footer-copyright line_animate">
          <div className="container">
            <div className="row">
              <div className="col-md-6">
                <p>© <FooterYear /> GauGram Dairy & Bakery. All rights reserved.</p>
              </div>
              <div className="col-md-6 text-md-end">
                <Link href="/privacy-policy">Privacy</Link>
                {" · "}
                <Link href="/terms">Terms</Link>
                {" · "}
                <Link href="/cookies">Cookies</Link>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
