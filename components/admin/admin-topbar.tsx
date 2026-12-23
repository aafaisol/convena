"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ChevronDown, LogOut, Menu, Search, Settings, UserRound } from "lucide-react";

import { signOut } from "@/app/actions/sign-out";
import { Greeting } from "@/components/dashboard/greeting";
import { menuItemClass, PopoverMenu } from "@/components/dashboard/popover-menu";

// Pages other than the overview show a plain title instead of the greeting.
const PAGE_TITLES: Record<string, { title: string; subtitle: string; /** null: no search box; the page puts its own controls in #admin-topbar-actions. */ search: string | null; searchAction?: string }> = {
  "/admin/settings": {
    title: "Settings",
    subtitle: "Configure and manage your Convena platform.",
    search: "Search settings…",
    searchAction: "/admin/settings",
  },
  "/admin/reports": {
    title: "Reports",
    subtitle: "Analyze platform performance, sales, attendees and financial reports.",
    search: null,
  },
  "/admin/payouts": {
    title: "Payouts",
    subtitle: "Manage organizer payouts, settlement requests and platform earnings.",
    search: "Search payouts, organizer or reference…",
    searchAction: "/admin/payouts",
  },
  "/admin/check-ins": {
    title: "Check-ins",
    subtitle: "Monitor attendee check-ins, validate tickets and track real-time entry across all events.",
    search: "Search by attendee, ticket ID or event…",
    searchAction: "/admin/check-ins",
  },
  "/admin/orders": {
    title: "Orders",
    subtitle: "Track all ticket orders, payments and transaction details across events.",
    search: "Search orders by ID, buyer, event or email…",
    searchAction: "/admin/orders",
  },
  "/admin/tickets": {
    title: "Tickets",
    subtitle: "Oversee all ticket types, sales performance and availability across events.",
    search: "Search by ticket name, event or organizer…",
    searchAction: "/admin/tickets",
  },
  "/admin/users": {
    title: "Users",
    subtitle: "Manage all platform users, their roles, access and activity on Convena.",
    search: "Search users by name, email or phone…",
    searchAction: "/admin/users",
  },
  "/admin/organizers": {
    title: "Organizers",
    subtitle: "Manage event organizers, verify accounts and oversee their activity on Convena.",
    search: "Search organizers by name, organization or email…",
    searchAction: "/admin/organizers",
  },
  "/admin/events": {
    title: "Events",
    subtitle: "Manage, review and oversee all events on Convena.",
    search: "Search events by title, organizer or location…",
    searchAction: "/admin/events",
  },
};

export type AdminShellUser = { name: string; firstName: string; email: string; initials: string };

export function AdminTopbar({ onOpenMenu, menuOpen, user: admin }: { onOpenMenu: () => void; menuOpen: boolean; user: AdminShellUser }) {
  const search = useRef<HTMLInputElement>(null);
  const pathname = usePathname();
  const page = Object.entries(PAGE_TITLES).find(([key]) => pathname === key || pathname.startsWith(key + "/"))?.[1];

  // Ctrl+K (or Cmd+K) jumps to the search box.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        search.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-[#E4DAF6] bg-[#F8F5FC]/90 px-4 py-3 backdrop-blur sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Open menu"
        aria-expanded={menuOpen}
        aria-controls="admin-sidebar"
        className="grid size-10 shrink-0 place-items-center rounded-xl border border-[#E4DAF6] bg-white text-[#14122B] outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] lg:hidden"
      >
        <Menu className="size-5" aria-hidden />
      </button>

      <div className="min-w-0 flex-1">
        {page ? (
          <>
            <h1 className="text-xl font-extrabold leading-tight tracking-tight text-[#14122B] sm:text-2xl">{page.title}</h1>
            <p className="hidden text-sm text-[#5B5B70] sm:block">{page.subtitle}</p>
          </>
        ) : (
          <>
            <Greeting name={admin.firstName} />
            <p className="hidden text-sm text-[#5B5B70] sm:block">Here&rsquo;s what&rsquo;s happening on Convena today.</p>
          </>
        )}
      </div>

      {page?.search === null ? (
        <div id="admin-topbar-actions" className="hidden shrink-0 items-center gap-3 xl:flex" />
      ) : (
        <form action={page?.searchAction ?? "/admin/search"} role="search" className="hidden md:block">
          <label htmlFor="admin-search" className="sr-only">
            {page?.search ?? "Search events, organizers, users or orders"}
          </label>
          <div className="flex h-11 w-72 items-center gap-2 rounded-xl border border-[#E4DAF6] bg-white px-3 focus-within:border-[#6D28F2] focus-within:ring-2 focus-within:ring-[#6D28F2]/25 xl:w-[26rem]">
            <Search className="size-4 shrink-0 text-[#5B5B70]" aria-hidden />
            <input
              ref={search}
              id="admin-search"
              name="q"
              type="search"
              placeholder={page?.search ?? "Search events, organizers, users or orders…"}
              className="w-0 min-w-0 flex-1 bg-transparent text-sm text-[#14122B] outline-none placeholder:text-[#8A86A0]"
            />
            <span aria-hidden className="hidden items-center gap-1 text-[0.7rem] font-semibold text-[#5B5B70] xl:flex">
              <kbd className="rounded-md border border-[#E4DAF6] bg-[#F8F5FC] px-1.5 py-0.5 font-sans">Ctrl</kbd>
              <kbd className="rounded-md border border-[#E4DAF6] bg-[#F8F5FC] px-1.5 py-0.5 font-sans">K</kbd>
            </span>
          </div>
        </form>
      )}

      <Link
        href="/admin/notifications"
        aria-label="Notifications (new activity)"
        className="relative grid size-10 shrink-0 place-items-center rounded-xl border border-[#E4DAF6] bg-white text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
      >
        <Bell className="size-5" aria-hidden />
        <span aria-hidden className="absolute right-2.5 top-2.5 size-2 rounded-full bg-[#F0524D] ring-2 ring-white" />
      </Link>

      <PopoverMenu
        label="Account menu"
        triggerClassName="flex items-center gap-2 rounded-xl border border-[#E4DAF6] bg-white py-1 pl-1 pr-2.5 outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
        trigger={
          <>
            <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-[#6D28F2] to-[#B01DC9] text-xs font-bold text-white">
              {admin.initials}
            </span>
            <ChevronDown className="size-4 text-[#5B5B70]" aria-hidden />
          </>
        }
      >
        <div className="px-3 pb-2 pt-1.5">
          <p className="text-sm font-bold text-[#14122B]">{admin.name}</p>
          <p className="truncate text-xs text-[#5B5B70]">{admin.email}</p>
        </div>
        <hr className="mb-1 border-[#E4DAF6]" />
        <Link href="/admin/settings" className={menuItemClass}>
          <UserRound className="size-4" aria-hidden /> Profile
        </Link>
        <Link href="/admin/settings" className={menuItemClass}>
          <Settings className="size-4" aria-hidden /> Settings
        </Link>
        <form action={signOut}>
          <input type="hidden" name="to" value="admin" />
          <button type="submit" className={menuItemClass + " w-full"}>
            <LogOut className="size-4" aria-hidden /> Log out
          </button>
        </form>
      </PopoverMenu>
    </header>
  );
}
