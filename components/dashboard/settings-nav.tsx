"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Landmark, Link2, ShieldCheck, SlidersHorizontal, User, type LucideIcon } from "lucide-react";

import { SETTINGS_SECTIONS } from "@/lib/settings-sections";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = { user: User, bank: Landmark, shield: ShieldCheck, bell: Bell, link: Link2, sliders: SlidersHorizontal };

export function SettingsNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Settings sections" className="min-w-0">
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0">
        {SETTINGS_SECTIONS.map((s) => {
          const Icon = ICONS[s.icon];
          const active = s.href === "/dashboard/settings" ? pathname === s.href : pathname.startsWith(s.href);
          return (
            <li key={s.slug} className="shrink-0 lg:shrink">
              <Link
                href={s.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-2xl border px-4 py-3 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#6D28F2] lg:px-5 lg:py-4",
                  active ? "border-[#D9C9F7] bg-[#F1EAFE]" : "border-[#E4DAF6] bg-white hover:bg-[#FBF8FF]",
                )}
              >
                <Icon className={cn("size-6 shrink-0", active ? "text-[#6A12B8]" : "text-[#4A4862]")} aria-hidden />
                <span className="min-w-0">
                  <span className="block whitespace-nowrap text-sm font-bold text-[#14122B] lg:whitespace-normal lg:text-base">{s.title}</span>
                  <span className="hidden text-sm leading-snug text-[#5B5B70] lg:block">{s.description}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
