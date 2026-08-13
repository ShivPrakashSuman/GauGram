"use client";

import type { SocialLinks } from "@/types/social";
import { SOCIAL_FIELDS } from "@/types/social";
import { socialLinksFromSettings, usePublicSettings } from "@/contexts/public-settings-context";

interface PersonSocialLinksProps {
  links?: SocialLinks | null;
  /** Use global site settings when person has no links */
  fallbackToSite?: boolean;
  listClassName?: string;
  inline?: boolean;
}

export function PersonSocialLinks({
  links,
  fallbackToSite = true,
  listClassName = "d-flex gap-2 list-unstyled justify-content-center mb-0",
  inline = false,
}: PersonSocialLinksProps) {
  const { settings } = usePublicSettings();
  const hasPerson = links && SOCIAL_FIELDS.some((f) => links[f.key]?.trim());
  const siteLinks = fallbackToSite ? socialLinksFromSettings(settings) : [];
  const items = hasPerson
    ? SOCIAL_FIELDS.filter((f) => links?.[f.key]?.trim()).map((f) => ({
        key: f.key,
        url: links![f.key]!,
        icon: f.icon,
      }))
    : siteLinks;

  if (!items.length) return null;

  if (inline) {
    return (
      <div className="bd-social">
        {items.map((s) => (
          <a key={s.key} href={s.url} target="_blank" rel="noreferrer" className="social-hover">
            <i className={s.icon} />
          </a>
        ))}
      </div>
    );
  }

  return (
    <ul className={listClassName}>
      {items.map((s) => (
        <li key={s.key}>
          <a href={s.url} target="_blank" rel="noreferrer" className="social-hover" aria-label={s.key}>
            <i className={s.icon} />
          </a>
        </li>
      ))}
    </ul>
  );
}
