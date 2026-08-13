"use client";

import { useMounted } from "@/hooks/useMounted";

export function FooterYear() {
  const mounted = useMounted();
  const year = mounted ? new Date().getFullYear() : 2026;
  return <>{year}</>;
}
