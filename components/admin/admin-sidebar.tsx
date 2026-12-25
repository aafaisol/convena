"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  CalendarCheck,
  CalendarDays,
  LayoutDashboard,
  ScanLine,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Ticket,
  UserCog,
  Users,
  Wallet,
  X,
} from "lucide-react";

import { UnreadDot } from "@/components/notifications/notification-bell";
import { cn } from "@/lib/utils";

// Only the overview exists so far; the other admin links 404 until those pages are built.
const NAV = [
  { href: "/admin", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/admin/events", label: "Events", Icon: CalendarDays },
  { href: "/admin/organizers", label: "Organizers", Icon: UserCog },
  { href: "/admin/users", label: "Users", Icon: Users },
  { href: "/admin/tickets", label: "Tickets", Icon: Ticket },
  { href: "/admin/orders", label: "Orders", Icon: ShoppingCart },
  { href: "/admin/check-ins", label: "Check-ins", Icon: ScanLine },
  { href: "/admin/notifications", label: "Notifications", Icon: Bell },
  { href: "/admin/payouts", label: "Payouts", Icon: Wallet },
  { href: "/admin/reports", label: "Reports", Icon: BarChart3 },
  { href: "/admin/settings", label: "Settings", Icon: Settings },
];

export function AdminSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();

  return (
    <>
      {open && <div aria-hidden onClick={onClose} className="fixed inset-0 z-40 bg-[#14122B]/50 backdrop-blur-[2px] lg:hidden" />}
      <aside
        id="admin-sidebar"
        aria-label="Admin"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-gradient-to-b from-[#6D28F2] via-[#6A12B8] to-[#3E0A78] text-white transition-transform duration-200 lg:visible lg:translate-x-0",
          open ? "translate-x-0" : "invisible -translate-x-full",
        )}
      >
        <div className="flex items-center justify-between px-6 pt-6">
          <Link href="/admin" aria-label="Convena admin home" className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-white">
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

        <span className="mx-6 mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide text-white">
          <ShieldCheck className="size-3.5" aria-hidden /> Admin Portal
        </span>

        <nav aria-label="Main" className="mt-6 flex-1 overflow-y-auto px-3">
          <ul className="space-y-1">
            {NAV.map(({ href, label, Icon }) => {
              const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white",
                      active ? "bg-white/20 text-white shadow-sm ring-1 ring-white/25" : "text-white/85 hover:bg-white/10 hover:text-white",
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
          <span aria-hidden className="mb-3 grid size-12 -rotate-6 place-items-center rounded-xl bg-gradient-to-br from-[#A66BFF] to-[#6D28F2] shadow-lg ring-1 ring-white/30">
            <CalendarCheck className="size-6 text-white" />
          </span>
          <p className="text-base font-bold leading-snug">Convena Admin</p>
          <p className="mt-1 text-xs leading-relaxed text-white/80">Manage the platform, users, events and transactions.</p>
        </div>
      </aside>
    </>
  );
}
