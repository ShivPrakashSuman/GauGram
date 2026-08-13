"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { fetchApi } from "@/lib/api";
import type { DashboardNotification } from "@/lib/dashboard/entities";

const POLL_MS = 20_000;

export function OrderNotificationPoller() {
  const seenRef = useRef<Set<string>>(new Set());
  const initRef = useRef(false);

  useEffect(() => {
    async function poll() {
      try {
        const list = await fetchApi<DashboardNotification[]>("/notifications", {
          unread: "true",
          all: "true",
        });
        const items = Array.isArray(list) ? list : [];
        if (!initRef.current) {
          items.forEach((n) => seenRef.current.add(n._id));
          initRef.current = true;
          return;
        }
        for (const n of items) {
          if (seenRef.current.has(n._id)) continue;
          seenRef.current.add(n._id);
          if (n.type === "new_order" || n.title?.toLowerCase().includes("order")) {
            toast.info(n.title, { description: n.message, duration: 8000 });
          }
        }
      } catch {
        /* ignore */
      }
    }

    poll();
    const id = setInterval(poll, POLL_MS);
    return () => clearInterval(id);
  }, []);

  return null;
}
