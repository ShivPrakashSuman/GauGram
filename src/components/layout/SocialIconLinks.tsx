"use client";

import {
  socialLinksFromSettings,
  usePublicSettings,
} from "@/contexts/public-settings-context";

interface SocialIconLinksProps {
  className?: string;
  listClassName?: string;
}

/** Template-style social icon list from dashboard settings */
export function SocialIconLinks({
  className = "bd-social",
  listClassName,
}: SocialIconLinksProps) {
  const { settings } = usePublicSettings();
  const links = socialLinksFromSettings(settings);
  if (!links.length) return null;

  if (listClassName) {
    return (
      <ul className={listClassName}>
        {links.map((s) => (
          <li key={s.key}>
            <a href={s.url} target="_blank" rel="noreferrer" aria-label={s.key}>
              <i className={s.icon} />
            </a>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className={className}>
      {links.map((s) => (
        <a key={s.key} href={s.url} target="_blank" rel="noreferrer" aria-label={s.key}>
          <i className={s.icon} />
        </a>
      ))}
    </div>
  );
}
