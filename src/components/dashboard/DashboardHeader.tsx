"use client";



import { useCallback, useEffect, useRef, useState } from "react";

import { Menu, LogOut, Bell, Sun, Moon } from "lucide-react";

import { toast } from "sonner";

import { useAuthStore } from "@/stores/auth-store";

import { useRouter } from "next/navigation";

import { fetchApi, patchApi } from "@/lib/api";

import type { DashboardNotification } from "@/lib/dashboard/entities";



interface DashboardHeaderProps {

  title: string;

  onMenuClick: () => void;

}



export function DashboardHeader({ title, onMenuClick }: DashboardHeaderProps) {

  const { user, logout } = useAuthStore();

  const router = useRouter();

  const [dark, setDark] = useState(true);

  const [open, setOpen] = useState(false);

  const [unread, setUnread] = useState(0);

  const [recent, setRecent] = useState<DashboardNotification[]>([]);

  const panelRef = useRef<HTMLDivElement>(null);
  const seenNotifIdsRef = useRef<Set<string>>(new Set());
  const notifsInitializedRef = useRef(false);
  const roleRef = useRef(user?.role);

  useEffect(() => {
    roleRef.current = user?.role;
  }, [user?.role]);

  useEffect(() => {
    const saved = localStorage.getItem("dashboard-theme");
    const isDark = saved !== "light";
    document.documentElement.setAttribute("data-dashboard-theme", isDark ? "dark" : "light");
    if (!isDark) {
      queueMicrotask(() => setDark(false));
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    try {
      const [countRes, list] = await Promise.all([
        fetchApi<{ count: number }>("/notifications/unread-count"),
        fetchApi<DashboardNotification[]>("/notifications", { all: "true", limit: 8 }),
      ]);
      const items = Array.isArray(list) ? list : [];
      setUnread(countRes?.count ?? 0);
      setRecent(items.slice(0, 6));

      // Consolidated order-toast alert (previously polled separately every 20s by OrderNotificationPoller).
      const isCounterStaff =
        roleRef.current === "super_admin" ||
        roleRef.current === "admin" ||
        roleRef.current === "employee";
      if (!notifsInitializedRef.current) {
        items.forEach((n) => seenNotifIdsRef.current.add(n._id));
        notifsInitializedRef.current = true;
      } else if (isCounterStaff) {
        for (const n of items) {
          if (seenNotifIdsRef.current.has(n._id)) continue;
          seenNotifIdsRef.current.add(n._id);
          if (!n.isRead && (n.type === "new_order" || n.title?.toLowerCase().includes("order"))) {
            toast.info(n.title, { description: n.message, duration: 8000 });
          }
        }
      }
    } catch {
      setUnread(0);
      setRecent([]);
    }
  }, []);

  useEffect(() => {
    const initId = setTimeout(() => {
      void loadNotifications();
    }, 0);
    const id = setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadNotifications();
      }
    }, 30000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void loadNotifications();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      clearTimeout(initId);
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [loadNotifications]);



  useEffect(() => {

    function onDoc(e: MouseEvent) {

      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {

        setOpen(false);

      }

    }

    if (open) document.addEventListener("mousedown", onDoc);

    return () => document.removeEventListener("mousedown", onDoc);

  }, [open]);



  const toggleTheme = () => {

    const next = !dark;

    setDark(next);

    localStorage.setItem("dashboard-theme", next ? "dark" : "light");

    document.documentElement.setAttribute("data-dashboard-theme", next ? "dark" : "light");

  };



  const handleLogout = async () => {

    await logout();

    router.push("/login");

  };



  async function markRead(id: string) {

    await patchApi(`/notifications/${id}/read`, {});

    void loadNotifications();

  }



  return (

    <header className="sticky top-0 z-40 flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#0a0a0a]/90 backdrop-blur-md">

      <div className="flex items-center gap-3">

        <button

          type="button"

          className="lg:hidden p-2 rounded-lg border border-white/10"

          onClick={onMenuClick}

          aria-label="Open menu"

        >

          <Menu size={20} />

        </button>

        <h5 className="text-lg font-semibold">{title}</h5>

      </div>

      <div className="flex items-center gap-2 sm:gap-3">

        <span className="text-sm text-gray-400 hidden sm:inline">{user?.name}</span>

        <span className="text-xs px-2 py-1 rounded bg-orange-500/20 text-orange-400 capitalize hidden xs:inline">

          {user?.role?.replace("_", " ")}

        </span>
        
        <div className="relative" ref={panelRef}>

          <button

            type="button"

            className="relative p-2 rounded-lg border border-white/10 hover:bg-white/5"

            onClick={() => setOpen((o) => !o)}

            aria-label="Notifications"

          >

            <Bell size={18} />

            {unread > 0 && (

              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] text-[10px] flex items-center justify-center rounded-full bg-[#ff5917] text-white font-bold px-1">

                {unread > 99 ? "99+" : unread}

              </span>

            )}

          </button>

          {open && (

            <div className="notification-box absolute right-0 mt-2 w-[min(300px,90vw)] rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2">

              <div className="px-4 py-3 border-b border-white/10 flex justify-between items-center">

                <span className="font-medium text-sm">Notifications</span>

                <button

                  type="button"

                  className="text-xs text-[#ff5917]"

                  onClick={() => {

                    setOpen(false);

                    router.push("/dashboard/notifications");

                  }}

                >

                  View all

                </button>

              </div>

              <ul className="max-h-72 overflow-y-auto">

                {recent.length === 0 ? (

                  <li className="px-4 py-6 text-sm text-gray-500 text-center">No notifications</li>

                ) : (

                  recent.map((n) => (

                    <li

                      key={n._id}

                      className={`px-3 py-2 border-b border-white/5 text-sm cursor-pointer hover:bg-white/5 ${!n.isRead ? "bg-[#ff5917]/5" : ""}`}

                      onClick={() => {

                        if (!n.isRead) void markRead(n._id);

                        setOpen(false);

                        router.push("/dashboard/notifications");

                      }}

                    >

                      <p className="font-medium line-clamp-1 mb-2">{n.title}</p>

                      {n.message && <p className="text-gray-400 text-xs mt-0.5 line-clamp-2 mb-0">{n.message}</p>}

                    </li>

                  ))

                )}

              </ul>

            </div>

          )}

        </div>

        <button

          type="button"

          onClick={toggleTheme}

          className="p-2 rounded-lg border border-white/10 hover:bg-white/5"

          aria-label="Toggle dashboard theme"

        >

          {dark ? <Sun size={18} /> : <Moon size={18} />}

        </button>

        <button

          type="button"

          onClick={handleLogout}

          className="p-2 rounded-lg border border-white/10 hover:bg-white/5"

          aria-label="Logout"

        >

          <LogOut size={18} />

        </button>

      </div>

    </header>

  );

}

