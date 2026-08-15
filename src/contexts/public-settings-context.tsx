"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { fetchApi } from "@/lib/api";
import { toBool } from "@/lib/utils";

export type PublicSettingsMap = Record<string, unknown>;

type PublicSettingsContextValue = {
  settings: PublicSettingsMap;
  loading: boolean;
};

const PublicSettingsContext = createContext<PublicSettingsContextValue>({
  settings: {},
  loading: true,
});

export function PublicSettingsProvider({
  children,
  initialSettings,
}: {
  children: ReactNode;
  /**
   * Settings resolved on the server. Without them the header and footer paint
   * their hardcoded fallbacks first — the wrong address and email — and only
   * correct themselves after hydration, which is also all a crawler ever sees.
   */
  initialSettings?: PublicSettingsMap;
}) {
  const [settings, setSettings] = useState<PublicSettingsMap>(initialSettings ?? {});
  const [loading, setLoading] = useState(!initialSettings);

  useEffect(() => {
    if (initialSettings) return;
    fetchApi<PublicSettingsMap>("/settings/public")
      .then(setSettings)
      .catch(() => setSettings({}))
      .finally(() => setLoading(false));
  }, [initialSettings]);

  const value = useMemo(() => ({ settings, loading }), [settings, loading]);

  return (
    <PublicSettingsContext.Provider value={value}>
      {children}
    </PublicSettingsContext.Provider>
  );
}

export function usePublicSettings() {
  return useContext(PublicSettingsContext);
}

export function settingStr(
  settings: PublicSettingsMap,
  key: string,
  fallback = ""
) {
  const v = settings[key];
  if (v == null || v === "") return fallback;
  return String(v);
}

export function settingBool(
  settings: PublicSettingsMap,
  key: string,
  fallback: boolean
) {
  return toBool(settings[key], fallback);
}

export function socialLinksFromSettings(settings: PublicSettingsMap) {
  const links: { key: string; url: string; icon: string }[] = [];
  const map: [string, string, string][] = [
    ["facebook_url", "fa-brands fa-facebook-f", "Facebook"],
    ["instagram_url", "fa-brands fa-instagram", "Instagram"],
    ["twitter_url", "fa-brands fa-twitter", "Twitter"],
    ["linkedin_url", "fa-brands fa-linkedin-in", "LinkedIn"],
    ["youtube_url", "fa-brands fa-youtube", "YouTube"],
    ["whatsapp_url", "fa-brands fa-whatsapp", "WhatsApp"],
    ["telegram_url", "fa-brands fa-telegram", "Telegram"],
  ];
  for (const [key, icon] of map) {
    const url = settingStr(settings, key);
    if (url) links.push({ key, url, icon });
  }
  return links;
}
