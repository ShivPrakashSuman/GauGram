"use client";

import { useEffect, useRef, useState } from "react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { PublicStats, SiteStats } from "@/lib/services/cms";

interface FunFact {
  key: string;
  value: number;
  label: string;
  icon: string;
  suffix?: string;
}

/** Counts up from 0 to `target` once the element scrolls into view. */
function Counter({ target, suffix }: { target: number; suffix?: string }) {
  const [value, setValue] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      const id = requestAnimationFrame(() => setValue(target));
      return () => cancelAnimationFrame(id);
    }

    const run = () => {
      if (started.current) return;
      started.current = true;
      const duration = 1600;
      let startTime: number | null = null;
      const step = (now: number) => {
        if (startTime === null) startTime = now;
        const progress = Math.min((now - startTime) / duration, 1);
        // easeOutCubic for a snappy finish
        const eased = 1 - Math.pow(1 - progress, 3);
        setValue(Math.round(eased * target));
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          run();
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [target]);

  return (
    <span ref={ref}>
      {value.toLocaleString("en-IN")}
      {suffix}
    </span>
  );
}

export function FunFactSection({
  stats,
  siteStats,
}: {
  stats: PublicStats;
  siteStats?: SiteStats | null;
}) {
  const facts: FunFact[] = [
    { key: "customers", value: stats.customers, label: "Happy Customers", icon: "fa-solid fa-users", suffix: "+" },
    { key: "farmers", value: stats.farmers, label: "Partner Farmers", icon: "fa-solid fa-tractor", suffix: "+" },
    { key: "products", value: stats.products, label: "Fresh Products", icon: "fa-solid fa-basket-shopping", suffix: "+" },
    { key: "orders", value: stats.orders, label: "Orders Delivered", icon: "fa-solid fa-truck-fast", suffix: "+" },
    { key: "franchises", value: stats.franchises, label: "Franchise Outlets", icon: "fa-solid fa-store", suffix: "+" },
    // Site engagement, so the row still reads as busy on a young catalogue.
    { key: "views", value: siteStats?.views ?? 0, label: "Website Visits", icon: "fa-solid fa-eye" },
    { key: "likes", value: siteStats?.likes ?? 0, label: "People Love Us", icon: "fa-solid fa-heart" },
  ];

  const visible = facts.filter((f) => (f.value ?? 0) > 0);
  if (!visible.length) return null;

  return (
    <section className="funfact-section">
      <div className="container">
        <div className="funfact-head">
          <SectionHeading
            subTitle="GauGram in numbers"
            title="Trusted by our neighbourhood"
            accentWords={2}
          />
        </div>

        <div className="funfact-grid">
          {visible.map((fact) => (
            <div key={fact.key} className="funfact-item">
              <span className="funfact-icon">
                <i className={fact.icon} aria-hidden="true" />
              </span>
              <p className="funfact-number">
                <Counter target={fact.value} suffix={fact.suffix} />
              </p>
              <span className="funfact-rule" aria-hidden="true" />
              <p className="funfact-label">{fact.label}</p>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        .funfact-section {
          position: relative;
          padding: clamp(3rem, 7vw, 5.5rem) 0;
          background:
            radial-gradient(120% 80% at 50% 0%, rgba(249, 115, 22, 0.10) 0%, rgba(249, 115, 22, 0) 60%),
            linear-gradient(180deg, #fbf8f3 0%, #f4f1ea 100%);
          border-block: 1px solid rgba(31, 41, 55, 0.06);
          overflow: hidden;
        }

        .funfact-head {
          text-align: center;
          margin-bottom: clamp(2rem, 4vw, 3rem);
        }
        .funfact-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 15px;
          border-radius: 999px;
          background: #ffffff;
          border: 1px solid rgba(255, 89, 23, 0.28);
          box-shadow: 0 6px 18px rgba(255, 89, 23, 0.08);
          font-size: 11.5px;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--bd-primary, #ff5917);
          margin-bottom: 14px;
        }
        .funfact-eyebrow::before {
          content: "";
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--bd-primary, #ff5917);
          box-shadow: 0 0 0 3px rgba(255, 89, 23, 0.18);
          flex-shrink: 0;
        }
        .funfact-title {
          font-size: clamp(1.75rem, 3.4vw, 2.5rem);
          font-weight: 800;
          letter-spacing: -0.02em;
          line-height: 1.15;
          color: #18181b;
          margin: 0;
          text-wrap: balance;
        }
        .funfact-title::after {
          content: "";
          display: block;
          width: 68px;
          height: 4px;
          margin: 12px auto 0;
          border-radius: 999px;
          background: linear-gradient(90deg, var(--bd-primary, #ff5917) 0%, #ff8a54 100%);
        }

        /*
         * auto-fit, not a fixed 4-column row. Three stats in a 2-up grid left the
         * last one stranded on its own line; this keeps any count balanced.
         */
        .funfact-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
          gap: clamp(0.75rem, 2vw, 1.25rem);
        }

        .funfact-item {
          text-align: center;
          padding: clamp(0.9rem, 2vw, 1.4rem) 0.6rem;
          background: rgba(255, 255, 255, 0.72);
          border: 1px solid rgba(31, 41, 55, 0.07);
          border-radius: 14px;
          box-shadow: 0 1px 2px rgba(31, 41, 55, 0.04);
          transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
        }
        .funfact-item:hover {
          transform: translateY(-4px);
          border-color: rgba(249, 115, 22, 0.35);
          box-shadow: 0 14px 30px rgba(31, 41, 55, 0.10);
        }

        /* A tinted disc rather than a solid orange blob with a heavy drop shadow —
           the number is meant to be the loudest thing here, not the icon. */
        .funfact-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 44px;
          height: 44px;
          border-radius: 50%;
          background: rgba(249, 115, 22, 0.12);
          color: #ea580c;
          font-size: 1.05rem;
          margin-bottom: 0.6rem;
        }

        .funfact-number {
          font-size: clamp(1.5rem, 3.6vw, 2.1rem);
          font-weight: 800;
          line-height: 1;
          letter-spacing: -0.02em;
          color: #1f2937;
          font-variant-numeric: tabular-nums;
          margin: 0;
        }

        .funfact-rule {
          display: block;
          width: 22px;
          height: 2px;
          border-radius: 999px;
          background: linear-gradient(90deg, #f97316, rgba(249, 115, 22, 0.25));
          margin: 0.5rem auto;
        }

        .funfact-label {
          font-size: 0.72rem;
          font-weight: 600;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: #6b7280;
          margin: 0;
        }

        @media (max-width: 480px) {
          .funfact-grid {
            grid-template-columns: repeat(2, 1fr);
            gap: 0.6rem;
          }
          /* An odd number of stats would leave the last one stranded in a half
             row; letting it span the pair reads as intended instead. */
          .funfact-item:last-child:nth-child(odd) {
            grid-column: 1 / -1;
          }
          .funfact-item {
            padding: 0.85rem 0.4rem;
          }
          .funfact-icon {
            width: 36px;
            height: 36px;
            font-size: 0.85rem;
            margin-bottom: 0.45rem;
          }
          .funfact-rule { margin: 0.4rem auto; }
          .funfact-label {
            font-size: 0.62rem;
            letter-spacing: 0.04em;
          }
        }

        body.dark-mode .funfact-section {
          background:
            radial-gradient(120% 80% at 50% 0%, rgba(249, 115, 22, 0.14) 0%, rgba(249, 115, 22, 0) 60%),
            linear-gradient(180deg, #14140f 0%, #0f0f0c 100%);
          border-block-color: rgba(255, 255, 255, 0.07);
        }
        body.dark-mode .funfact-title { color: #f3f4f6; }
        body.dark-mode .funfact-item {
          background: rgba(255, 255, 255, 0.04);
          border-color: rgba(255, 255, 255, 0.08);
        }
        body.dark-mode .funfact-number { color: #f9fafb; }
        body.dark-mode .funfact-label { color: #9ca3af; }

        @media (prefers-reduced-motion: reduce) {
          .funfact-item { transition: none; }
          .funfact-item:hover { transform: none; }
        }
      `}</style>
    </section>
  );
}
