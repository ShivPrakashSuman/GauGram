"use client";

import { useEffect, useState } from "react";

/** Returns true only after client mount — avoids hydration mismatches. */
export function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
