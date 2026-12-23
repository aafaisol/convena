"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { jakarta } from "@/lib/fonts";
import { cn } from "@/lib/utils";

/* Placeholder routes. Point these at the real pages as they get built. */
const navLinks = [
  { label: "Discover Events", href: "/events" },
  { label: "Create an Event", href: "/events/new" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Pricing", href: "/pricing" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header
      className={cn(
        jakarta.className,
        "sticky top-0 z-50 border-b border-[#EEE8FA] bg-white/90 backdrop-blur",
      )}
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-5 sm:px-8 lg:h-24">
        <Link
          href="/"
          aria-label="Convena home"
          className="shrink-0 rounded-lg focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          <Image
            src="/brand/convena-logo.png"
            alt="Convena"
            width={640}
            height={173}
            priority
            className="h-9 w-auto sm:h-11 lg:h-12"
          />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-10 text-[1.05rem] font-semibold text-[#14122B]">
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="rounded-md py-2 transition-colors hover:text-[#6D28F2] focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:outline-none"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Button
            asChild
            variant="outline"
            className="h-12 rounded-xl border-[#E1D6FB] bg-white px-6 text-base font-semibold text-[#14122B] hover:border-[#C4B0F8] hover:bg-[#F6F1FF]"
          >
            <Link href="/login">Log In</Link>
          </Button>
          <Button
            asChild
            className="h-12 rounded-xl bg-[#6D28F2] px-6 text-base font-semibold text-white shadow-[0_12px_26px_-12px_rgba(109,40,242,0.7)] hover:bg-[#5A1FD6]"
          >
            <Link href="/signup/organizer">Get Started</Link>
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          className="inline-flex size-11 items-center justify-center rounded-xl border border-[#E1D6FB] text-[#14122B] transition-colors hover:bg-[#F6F1FF] focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:outline-none lg:hidden"
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open && (
        <div
          id="mobile-menu"
          className="border-t border-[#EEE8FA] bg-white px-5 pt-3 pb-6 lg:hidden"
        >
          <ul className="flex flex-col text-lg font-semibold text-[#14122B]">
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-lg py-3 hover:text-[#6D28F2]"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Button
              asChild
              variant="outline"
              className="h-12 rounded-xl border-[#E1D6FB] bg-white text-base font-semibold text-[#14122B]"
            >
              <Link href="/login" onClick={() => setOpen(false)}>
                Log In
              </Link>
            </Button>
            <Button
              asChild
              className="h-12 rounded-xl bg-[#6D28F2] text-base font-semibold text-white hover:bg-[#5A1FD6]"
            >
              <Link href="/signup/organizer" onClick={() => setOpen(false)}>
                Get Started
              </Link>
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
