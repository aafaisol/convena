"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  LayoutDashboard,
  Bell,
  Settings,
  ShoppingBag,
  Ticket,
  Users,
  Wallet,
  X,
} from "lucide-react";

import { UnreadDot } from "@/components/notifications/notification-bell";
import { cn } from "@/lib/utils";

// Sub-pages other than the overview don't exist yet; these links will 404 until they are built.
const NAV = [
  { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/dashboard/events", label: "Events", Icon: CalendarDays },
  { href: "/dashboard/tickets", label: "Tickets", Icon: Ticket },
  { href: "/dashboard/orders", label: "Orders", Icon: ShoppingBag },
  { href: "/dashboard/attendees", label: "Attendees", Icon: Users },
  { href: "/dashboard/notifications", label: "Notifications", Icon: Bell },
  { href: "/dashboard/analytics", label: "Analytics", Icon: BarChart3 },
  { href: "/dashboard/payouts", label: "Payouts", Icon: Wallet },
  { href: "/dashboard/settings", label: "Settings", Icon: Settings },
];

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();

  return (
    <>
      {open && (
        <div
          aria-hidden
          onClick={onClose}
          className="fixed inset-0 z-40 bg-[#14122B]/50 backdrop-blur-[2px] lg:hidden"
        />
      )}
      <aside
        id="dashboard-sidebar"
        aria-label="Dashboard"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-gradient-to-b from-[#6D28F2] via-[#6A12B8] to-[#3E0A78] text-white transition-transform duration-200 lg:visible lg:translate-x-0",
          open ? "translate-x-0" : "invisible -translate-x-full",
        )}
      >
        <div className="flex items-center justify-between px-6 pt-6">
          <Link href="/" aria-label="Convena home" className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-white">
            <Image src="/brand/convena-logo-white.png" alt="Convena" width={640} height={173} className="h-8 w-auto" priority />
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="grid size-9 place-items-center rounded-lg text-white/80 outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white lg:hidden"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <span className="mx-6 mt-3 w-fit rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide text-white">
          Organizer
        </span>

        <nav aria-label="Main" className="mt-6 flex-1 overflow-y-auto px-3">
          <ul className="space-y-1">
            {NAV.map(({ href, label, Icon }) => {
              const active = href === "/dashboard" ? pathname === href : pathname.startsWith(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white",
                      active ? "bg-white text-[#6A12B8] shadow-sm" : "text-white/85 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <Icon className="size-[18px]" aria-hidden />
                    {label}
                    {href.endsWith("/notifications") && <UnreadDot />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="m-4 rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
          <p className="text-sm font-bold leading-snug">Create your next event today.</p>
          <p className="mt-1 text-xs leading-relaxed text-white/75">Set up tickets and start selling in minutes.</p>
          <Link
            href="/dashboard/events/new"
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#6A12B8] outline-none transition-colors hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#3E0A78]"
          >
            Create Event <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </aside>
    </>
  );
}
