"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Sidebar } from "./Sidebar";
import { DashboardHeader } from "./DashboardHeader";

interface DashboardShellContextValue {
  insideLayout: boolean;
  setTitle: (title: string) => void;
}

const DashboardShellContext = createContext<DashboardShellContextValue>({
  insideLayout: false,
  setTitle: () => {},
});

function DashboardChrome({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => {
      if (mq.matches) setSidebarOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (sidebarOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [sidebarOpen]);

  return (
    <div className="dashboard-root">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      {sidebarOpen && (
        <button
          type="button"
          className="dashboard-overlay lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar overlay"
        />
      )}
      <div className="dashboard-main">
        <DashboardHeader title={title} onMenuClick={() => setSidebarOpen(true)} />
        <main className="p-4 md:p-6 max-w-[1600px] mx-auto w-full min-w-0 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}

/**
 * Mounted once in `src/app/dashboard/layout.tsx` so Sidebar, DashboardHeader,
 * theme state, and notification polling persist across dashboard navigations.
 */
export function DashboardLayoutShell({ children }: { children: React.ReactNode }) {
  const [title, setTitle] = useState("Dashboard");
  const ctx = useMemo(() => ({ insideLayout: true, setTitle }), []);

  return (
    <DashboardShellContext.Provider value={ctx}>
      <DashboardChrome title={title}>{children}</DashboardChrome>
    </DashboardShellContext.Provider>
  );
}

interface DashboardShellProps {
  title: string;
  children: React.ReactNode;
}

export function DashboardShell({ title, children }: DashboardShellProps) {
  const ctx = useContext(DashboardShellContext);

  useEffect(() => {
    if (ctx.insideLayout) {
      ctx.setTitle(title);
    }
  }, [ctx, title]);

  if (ctx.insideLayout) {
    return <>{children}</>;
  }

  return <DashboardChrome title={title}>{children}</DashboardChrome>;
}
