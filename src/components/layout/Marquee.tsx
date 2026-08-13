"use client";

import {
  settingStr,
  usePublicSettings,
} from "@/contexts/public-settings-context";

export type MarqueeItem = { text: string; active?: boolean; priority?: number };

function parseMarqueeItems(settings: Record<string, unknown>): MarqueeItem[] {
  const raw = settings.marquee_items;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw) as MarqueeItem[];
      if (Array.isArray(parsed)) {
        return parsed
          .filter((i) => i.active !== false && i.text?.trim())
          .sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));
      }
    } catch {
      /* fall through */
    }
  }
  if (Array.isArray(raw)) {
    return (raw as MarqueeItem[])
      .filter((i) => i.active !== false && i.text?.trim())
      .sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));
  }
  const text =
    settingStr(settings, "marquee_text") || settingStr(settings, "announcement_text");
  if (!text) return [];
  return text.split("|").map((t, i) => ({ text: t.trim(), active: true, priority: i }));
}

const FALLBACK: MarqueeItem[] = [
  { text: "Fresh Dairy & Bakery delivered within 2KM", active: true },
  { text: "Premium A2 milk & artisan bakery — order online", active: true },
];

export function Marquee() {
  const { settings } = usePublicSettings();
  const items = parseMarqueeItems(settings);
  const active = items.length ? items : FALLBACK;
  const loop = [...active, ...active, ...active, ...active];

  return (
    <div className="marquee-section mrq-loop">
      <ul className="marquee-track">
        {loop.map((item, i) => (
          <li key={`${item.text}-${i}`} className={`item wow ${i % 2 === 0 ? "slideInLeft" : "slideInRight"}`}>
            <span>{item.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
