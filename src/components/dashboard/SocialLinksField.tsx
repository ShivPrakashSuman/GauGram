"use client";

import type { SocialLinks } from "@/types/social";
import { SOCIAL_FIELDS } from "@/types/social";

interface SocialLinksFieldProps {
  value?: SocialLinks;
  onChange: (links: SocialLinks) => void;
}

export function SocialLinksField({ value = {}, onChange }: SocialLinksFieldProps) {
  const set = (key: keyof SocialLinks, v: string) => {
    onChange({ ...value, [key]: v });
  };

  return (
    <div className="col-span-full space-y-3">
      <p className="dash-label mb-0">Social media links</p>
      <div className="grid sm:grid-cols-2 gap-3">
        {SOCIAL_FIELDS.map(({ key, label, icon }) => (
          <div key={key}>
            <label className="text-xs text-gray-500 flex items-center gap-2 mb-1">
              <i className={icon} /> {label}
            </label>
            <input
              className="dash-input"
              placeholder={`https://${key}.com/...`}
              value={value[key] || ""}
              onChange={(e) => set(key, e.target.value)}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-2 flex-wrap pt-1">
        {SOCIAL_FIELDS.filter((f) => value[f.key]).map((f) => (
          <a
            key={f.key}
            href={value[f.key]}
            target="_blank"
            rel="noreferrer"
            className="w-9 h-9 rounded-full border border-white/10 flex items-center justify-center text-[#ff5917] hover:bg-[#ff5917]/10"
            title={f.label}
          >
            <i className={f.icon} />
          </a>
        ))}
      </div>
    </div>
  );
}
