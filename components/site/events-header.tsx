"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, Search, X } from "lucide-react";

import { jakarta } from "@/lib/fonts";
import { cn } from "@/lib/utils";

const links = [
  { label: "Home", href: "/" },
  { label: "Events", href: "/events" },
  { label: "Organizers", href: "/organizers" },
  { label: "How it Works", href: "/how-it-works" },
];

/** Header for the public events pages. `active` is the nav item that is highlighted. */
export function EventsHeader({ active = "Events" }: { active?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <header className={cn(jakarta.className, "sticky top-0 z-50 border-b border-[#EEE8FA] bg-[#FDFBFF]/95 backdrop-blur")}>
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" aria-label="Convena home" className="shrink-0 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2">
          <Image src="/brand/convena-logo.png" alt="Convena" width={640} height={173} priority className="h-9 w-auto sm:h-10" />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-2 text-[1.02rem] font-semibold text-[#14122B]">
            {links.map((l) => (
              <li key={l.label}>
                <Link
                  href={l.href}
                  aria-current={l.label === active ? "page" : undefined}
                  className={cn("rounded-full px-5 py-2.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#6D28F2]", l.label === active ? "bg-[#EADCFD] text-[#14122B]" : "hover:bg-[#F1EAFE]")}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-3">
          <Link href="/events#search" aria-label="Search events" className="grid size-10 place-items-center rounded-full bg-white sm:size-11 text-[#14122B] ring-1 ring-[#E9E0FA] outline-none hover:bg-[#F6F1FF] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
            <Search className="size-5" aria-hidden />
          </Link>
          <Link href="/login" className="hidden h-11 items-center rounded-full bg-[#F1EAFE] px-5 font-semibold text-[#14122B] outline-none hover:bg-[#E8DBFC] focus-visible:ring-2 focus-visible:ring-[#6D28F2] sm:inline-flex">
            Sign In
          </Link>
          <Link href="/signup/organizer" className="inline-flex h-10 items-center whitespace-nowrap rounded-full bg-[#4B0F93] px-3.5 text-sm sm:h-11 font-bold text-white outline-none hover:bg-[#3E0C7B] focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 sm:px-5 sm:text-base">
            Create Event
          </Link>
          <button type="button" aria-expanded={open} aria-controls="events-mobile-nav" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((v) => !v)} className="grid size-10 place-items-center rounded-full ring-1 ring-[#E9E0FA] outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] sm:size-11 lg:hidden">
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="events-mobile-nav" aria-label="Mobile" className="border-t border-[#EEE8FA] bg-white px-5 py-3 lg:hidden">
          <ul className="space-y-1 font-semibold text-[#14122B]">
            {[...links, { label: "Sign In", href: "/login" }].map((l) => (
              <li key={l.label}>
                <Link href={l.href} onClick={() => setOpen(false)} aria-current={l.label === active ? "page" : undefined} className={cn("block rounded-xl px-4 py-3", l.label === active ? "bg-[#EADCFD]" : "hover:bg-[#F1EAFE]")}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
