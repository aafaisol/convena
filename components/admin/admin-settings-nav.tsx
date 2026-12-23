"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Bell, CreditCard, Landmark, Layers, Mail, Palette, Percent, Puzzle, Settings, ShieldCheck, Users, type LucideIcon } from "lucide-react";

import { ADMIN_SETTINGS_SECTIONS } from "@/lib/admin-settings-config";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  general: Settings,
  branding: Palette,
  payments: CreditCard,
  bank: Landmark,
  fees: Percent,
  bell: Bell,
  shield: ShieldCheck,
  users: Users,
  mail: Mail,
  puzzle: Puzzle,
  system: Layers,
};

function List({ query }: { query: string }) {
  const pathname = usePathname();
  const q = query.trim().toLowerCase();
  const sections = q ? ADMIN_SETTINGS_SECTIONS.filter((s) => `${s.title} ${s.keywords}`.toLowerCase().includes(q)) : ADMIN_SETTINGS_SECTIONS;

  return (
    <nav aria-label="Settings sections" className="min-w-0">
      {q && (
        <p role="status" className="mb-2 px-1 text-sm text-[#5B5B70]">
          {sections.length === 0 ? `No settings match “${query}”.` : `${sections.length} section${sections.length === 1 ? "" : "s"} match “${query}”.`}{" "}
          <Link href="/admin/settings" className="font-bold text-[#6A12B8] underline-offset-2 hover:underline">
            Clear
          </Link>
        </p>
      )}
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:rounded-2xl lg:border lg:border-[#EDE5FA] lg:bg-white lg:p-3 lg:pb-3 lg:shadow-[0_8px_24px_-16px_rgba(62,10,120,0.25)]">
        {sections.map((s) => {
          const Icon = ICONS[s.icon];
          const active = s.href === "/admin/settings" ? pathname === s.href : pathname === s.href || pathname.startsWith(s.href + "/");
          return (
            <li key={s.slug} className="shrink-0 lg:shrink">
              <Link
                href={s.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl border px-4 py-2.5 text-sm font-semibold whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#6D28F2] lg:border-transparent lg:py-3 lg:text-base lg:whitespace-normal",
                  active ? "border-transparent bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] text-white shadow-md" : "border-[#E4DAF6] bg-white text-[#14122B] hover:bg-[#F6F1FD] lg:bg-transparent",
                )}
              >
                <Icon className="size-5 shrink-0" aria-hidden />
                {s.title}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function WithQuery() {
  const q = useSearchParams().get("q") ?? "";
  return <List query={q.slice(0, 100)} />;
}

/** The list of settings sections. The top-bar search (?q=) narrows it to sections whose name or keywords match. */
export function AdminSettingsNav() {
  return (
    <Suspense fallback={<List query="" />}>
      <WithQuery />
    </Suspense>
  );
}
