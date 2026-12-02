"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { fetchApi, putApi } from "@/lib/api";
import { uploadDashboardFile } from "@/lib/dashboard/api";
import type { BannerSlide } from "@/types";
import type { HomepageSettings } from "@/lib/dashboard/entities";
import type { HomepageOffer } from "@/lib/services/cms";

interface SlideRow extends BannerSlide {
  enabled?: boolean;
  id?: string;
}

export default function HomepageCmsPage() {
  const [slides, setSlides] = useState<SlideRow[]>([]);
  const [settings, setSettings] = useState<HomepageSettings & { offers?: HomepageOffer[] }>({
    showTestimonials: true,
    showTeam: true,
    showBlog: true,
    showFarmerHighlights: true,
    offers: [],
    appDownload: {
      enabled: true,
      badge: "GAUGRAM ON THE GO",
      title: "",
      description: "",
      playStoreUrl: "",
      appStoreUrl: "",
    },
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [hero, homepage] = await Promise.all([
        fetchApi<Record<string, unknown>>("/cms/hero").catch(() => ({})),
        fetchApi<Record<string, unknown>>("/cms/homepage").catch(() => ({})),
      ]);
      const heroData = hero as Record<string, unknown>;
      const homeData = homepage as Record<string, unknown>;
      const raw = heroData.slides as SlideRow[] | undefined;
      setSlides(Array.isArray(raw) ? raw : []);
      const appDl = (homeData.appDownload as HomepageSettings["appDownload"]) || {};
      setSettings({
        showTestimonials: homeData.showTestimonials !== false,
        showTeam: homeData.showTeam !== false,
        showBlog: homeData.showBlog !== false,
        showFarmerHighlights: Boolean(homeData.showFarmerHighlights),
        offers: Array.isArray(homeData.offers) ? (homeData.offers as HomepageOffer[]) : [],
        appDownload: {
          enabled: appDl.enabled !== false,
          badge: appDl.badge ?? "GAUGRAM ON THE GO",
          title: appDl.title ?? "",
          description: appDl.description ?? "",
          playStoreUrl: appDl.playStoreUrl ?? "",
          appStoreUrl: appDl.appStoreUrl ?? "",
        },
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(id);
  }, [load]);

  function addSlide() {
    setSlides((s) => [
      ...s,
      {
        subTitle: "",
        title: "",
        highlight: "",
        description: "",
        ctaText: "ORDER NOW",
        ctaLink: "/shop",
        image: "",
        enabled: true,
      },
    ]);
  }

  async function uploadSlideImage(index: number, file: File) {
    const res = await uploadDashboardFile(file, "banners");
    setSlides((s) => s.map((row, i) => (i === index ? { ...row, image: res.url } : row)));
  }

  async function saveAll() {
    setSaving(true);
    try {
      await Promise.all([
        putApi("/cms/hero", { data: { slides } }),
        putApi("/cms/homepage", { data: settings }),
      ]);
      toast.success("Homepage updated");
    } catch {
      toast.error("Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <DashboardShell title="Homepage CMS"><div className="dash-skeleton h-48 rounded-lg" /></DashboardShell>;

  return (
    <DashboardShell title="Homepage CMS">
      <div className="space-y-6 max-w-4xl">
        <div className="dash-card">
          <h3 className="font-semibold mb-4">Section visibility</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            {(
              [
                ["showTestimonials", "Testimonials section"],
                ["showTeam", "Team section"],
                ["showBlog", "Blog section"],
                ["showFarmerHighlights", "Farmer highlights"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={Boolean(settings[key])}
                  onChange={(e) => setSettings((s) => ({ ...s, [key]: e.target.checked }))}
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        <div className="dash-card">
          <h3 className="font-semibold mb-4">Download Our App section</h3>
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={settings.appDownload?.enabled !== false}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    appDownload: { ...s.appDownload, enabled: e.target.checked },
                  }))
                }
              />
              Show Download App section on homepage
            </label>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                className="dash-input"
                placeholder="Badge (e.g. GAUGRAM ON THE GO)"
                value={settings.appDownload?.badge ?? ""}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    appDownload: { ...s.appDownload, badge: e.target.value },
                  }))
                }
              />
              <input
                className="dash-input"
                placeholder="Headline override (blank = Fresh goodness. Just a tap away.)"
                value={settings.appDownload?.title ?? ""}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    appDownload: { ...s.appDownload, title: e.target.value },
                  }))
                }
              />
              <input
                className="dash-input"
                placeholder="Google Play Store URL"
                value={settings.appDownload?.playStoreUrl ?? ""}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    appDownload: { ...s.appDownload, playStoreUrl: e.target.value },
                  }))
                }
              />
              <input
                className="dash-input"
                placeholder="Apple App Store URL"
                value={settings.appDownload?.appStoreUrl ?? ""}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    appDownload: { ...s.appDownload, appStoreUrl: e.target.value },
                  }))
                }
              />
            </div>
            <input
              className="dash-input"
              placeholder="Subtitle description"
              value={settings.appDownload?.description ?? ""}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  appDownload: { ...s.appDownload, description: e.target.value },
                }))
              }
            />
          </div>
        </div>

        <div className="dash-card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold">Offer banners (max 3)</h3>
            <button
              type="button"
              className="dash-btn-ghost text-sm"
              onClick={() =>
                setSettings((s) => ({
                  ...s,
                  offers: [
                    ...(s.offers || []),
                    {
                      subtitle: "ON THIS WEEK",
                      title: "Special Offer",
                      description: "Limited time",
                      buttonText: "ORDER NOW",
                      buttonLink: "/shop",
                      enabled: true,
                    },
                  ].slice(0, 3),
                }))
              }
              disabled={(settings.offers?.length ?? 0) >= 3}
            >
              + Add offer
            </button>
          </div>
          <div className="space-y-4">
            {(settings.offers || []).map((offer, i) => (
              <div key={i} className="border border-white/10 rounded-lg p-4 space-y-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={offer.enabled !== false}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        offers: (s.offers || []).map((o, j) =>
                          j === i ? { ...o, enabled: e.target.checked } : o
                        ),
                      }))
                    }
                  />
                  Enabled
                </label>
                <div className="grid sm:grid-cols-2 gap-2">
                  <input
                    className="dash-input"
                    placeholder="Subtitle"
                    value={offer.subtitle ?? ""}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        offers: (s.offers || []).map((o, j) =>
                          j === i ? { ...o, subtitle: e.target.value } : o
                        ),
                      }))
                    }
                  />
                  <input
                    className="dash-input"
                    placeholder="Title"
                    value={offer.title ?? ""}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        offers: (s.offers || []).map((o, j) =>
                          j === i ? { ...o, title: e.target.value } : o
                        ),
                      }))
                    }
                  />
                  <input
                    className="dash-input"
                    placeholder="Button link"
                    value={offer.buttonLink ?? ""}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        offers: (s.offers || []).map((o, j) =>
                          j === i ? { ...o, buttonLink: e.target.value } : o
                        ),
                      }))
                    }
                  />
                  <input
                    className="dash-input"
                    placeholder="Image URL"
                    value={offer.productImage ?? ""}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        offers: (s.offers || []).map((o, j) =>
                          j === i ? { ...o, productImage: e.target.value } : o
                        ),
                      }))
                    }
                  />
                </div>
                <button
                  type="button"
                  className="dash-btn-danger text-xs"
                  onClick={() =>
                    setSettings((s) => ({
                      ...s,
                      offers: (s.offers || []).filter((_, j) => j !== i),
                    }))
                  }
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="dash-card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold">Hero banners</h3>
            <button type="button" className="dash-btn-ghost text-sm" onClick={addSlide}>
              + Add slide
            </button>
          </div>
          <div className="space-y-4">
            {slides.map((slide, i) => (
              <div key={i} className="border border-white/10 rounded-lg p-4 space-y-3">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={slide.enabled !== false}
                    onChange={(e) =>
                      setSlides((s) => s.map((row, j) => (j === i ? { ...row, enabled: e.target.checked } : row)))
                    }
                  />
                  Enabled on homepage
                </label>
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    className="dash-input"
                    placeholder="Sub title"
                    value={slide.subTitle ?? ""}
                    onChange={(e) => setSlides((s) => s.map((row, j) => (j === i ? { ...row, subTitle: e.target.value } : row)))}
                  />
                  <input
                    className="dash-input"
                    placeholder="Title"
                    value={slide.title ?? ""}
                    onChange={(e) => setSlides((s) => s.map((row, j) => (j === i ? { ...row, title: e.target.value } : row)))}
                  />
                  <input
                    className="dash-input"
                    placeholder="Highlight word"
                    value={slide.highlight ?? ""}
                    onChange={(e) => setSlides((s) => s.map((row, j) => (j === i ? { ...row, highlight: e.target.value } : row)))}
                  />
                  <input
                    className="dash-input"
                    placeholder="CTA link"
                    value={slide.ctaLink ?? ""}
                    onChange={(e) => setSlides((s) => s.map((row, j) => (j === i ? { ...row, ctaLink: e.target.value } : row)))}
                  />
                </div>
                <textarea
                  className="dash-input"
                  placeholder="Description"
                  rows={2}
                  value={slide.description ?? ""}
                  onChange={(e) => setSlides((s) => s.map((row, j) => (j === i ? { ...row, description: e.target.value } : row)))}
                />
                {slide.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={slide.image} alt="" className="h-20 object-contain" />
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadSlideImage(i, f);
                  }}
                />
                <button
                  type="button"
                  className="dash-btn-danger text-xs"
                  onClick={() => setSlides((s) => s.filter((_, j) => j !== i))}
                >
                  Remove slide
                </button>
              </div>
            ))}
            {slides.length === 0 && <p className="text-gray-400 text-sm">No slides. Add a hero banner.</p>}
          </div>
        </div>

        <button type="button" className="dash-btn-primary" onClick={saveAll} disabled={saving}>
          {saving ? "Saving…" : "Save homepage"}
        </button>
      </div>
    </DashboardShell>
  );
}
