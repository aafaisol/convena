"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

import { AnalyticsFiltersProvider } from "./analytics-filters";
import { Sidebar } from "./sidebar";
import { Topbar, type ShellUser } from "./topbar";

export function DashboardShell({ children, user, eventOptions }: { children: ReactNode; user: ShellUser; eventOptions?: { slug: string; title: string }[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close the phone menu after navigating.
  useEffect(() => setOpen(false), [pathname]);

  // Escape closes the phone menu.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <AnalyticsFiltersProvider eventOptions={eventOptions}>
      <div className="min-h-screen bg-[#F8F5FC] text-[#14122B]">
        <a
          href="#dashboard-main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#6A12B8] focus:shadow-lg"
        >
          Skip to content
        </a>
        <Sidebar open={open} onClose={() => setOpen(false)} />
        <div className="lg:pl-64">
          <Topbar user={user} menuOpen={open} onOpenMenu={() => setOpen(true)} />
          <main id="dashboard-main" className="px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </AnalyticsFiltersProvider>
  );
}
