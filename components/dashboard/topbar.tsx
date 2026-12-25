"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Bell, ChevronDown, FileText, LogOut, Menu, Rocket, Search, Settings, UserRound } from "lucide-react";

import { signOut } from "@/app/actions/sign-out";

import { AnalyticsFilterControls, RangeFilter } from "./analytics-filters";
import { Greeting } from "./greeting";
import { menuItemClass, PopoverMenu } from "./popover-menu";

// Pages other than the overview show a plain title instead of the greeting.
const PAGE_TITLES: Record<string, { title: string; subtitle: string; search?: string; back?: string; backLabel?: string }> = {
  "/dashboard/tickets/new": { title: "Create Ticket Type", subtitle: "Add a new ticket type with its price, quantity and options.", back: "/dashboard/tickets", backLabel: "Back to tickets" },
  "/dashboard/events/new": { title: "Create Event", subtitle: "Set up your event, add tickets, and publish to start receiving attendees.", back: "/dashboard/events", backLabel: "Back to events" },
  "/dashboard/settings": { title: "Settings", subtitle: "Manage your account, organization, payments, and platform preferences.", search: "Search settings…" },
  "/dashboard/payouts": { title: "Payouts", subtitle: "Manage your earnings, payouts, and withdrawal history." },
  "/dashboard/analytics": { title: "Analytics", subtitle: "Track your event performance, sales, and attendee insights." },
  "/dashboard/attendees": { title: "Attendees", subtitle: "Manage your event attendees, check-ins, and attendance records." },
  "/dashboard/orders": { title: "Orders", subtitle: "Track and manage all ticket orders for your events." },
  "/dashboard/tickets": { title: "Tickets", subtitle: "Create and manage ticket types, pricing, and sales for your events." },
  "/dashboard/events": { title: "Events", subtitle: "Create, manage and track all your events in one place." },
};

export type ShellUser = { name: string; firstName: string; email: string; initials: string };

export function Topbar({ onOpenMenu, menuOpen, user: organizer }: { onOpenMenu: () => void; menuOpen: boolean; user: ShellUser }) {
  const pathname = usePathname();
  // Sub-pages (like /dashboard/settings/security) share their parent page's title.
  const editingTicket = /^\/dashboard\/tickets\/[^/]+\/edit$/.test(pathname);
  const page = editingTicket
    ? { title: "Edit Ticket Type", subtitle: "Change the price, quantity and other details of this ticket.", back: "/dashboard/tickets", backLabel: "Back to tickets" }
    : Object.entries(PAGE_TITLES).find(([key]) => pathname === key || pathname.startsWith(key + "/"))?.[1];
  // The per-event ticket page draws its own title, breadcrumb and buttons.
  const ownHeader = /^\/dashboard\/tickets\/event\/[^/]+(\/check-in)?$/.test(pathname) || /^\/dashboard\/events\/(?!new$)[^/]+\/edit$/.test(pathname);
  const analytics = pathname === "/dashboard/analytics";
  const payoutsPage = pathname === "/dashboard/payouts";
  const creating = pathname === "/dashboard/events/new";

  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-[#E4DAF6] bg-[#F8F5FC]/90 px-4 py-3 backdrop-blur sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Open menu"
        aria-expanded={menuOpen}
        aria-controls="dashboard-sidebar"
        className="grid size-10 shrink-0 place-items-center rounded-xl border border-[#E4DAF6] bg-white text-[#14122B] outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] lg:hidden"
      >
        <Menu className="size-5" aria-hidden />
      </button>

      {!ownHeader && page?.back && (
        <Link
          href={page.back}
          aria-label={page.backLabel ?? "Back"}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-[#F1EAFE] text-[#6A12B8] outline-none hover:bg-[#E6DAFC] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
        >
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
      )}

      <div className="min-w-0 flex-1">
        {ownHeader ? null : page ? (
          <>
            <h1 className="text-xl font-extrabold leading-tight tracking-tight text-[#14122B] sm:text-2xl">{page.title}</h1>
            <p className="hidden text-sm text-[#5B5B70] sm:block">{page.subtitle}</p>
          </>
        ) : (
          <>
            <Greeting name={organizer.firstName} />
            <p className="hidden text-sm text-[#5B5B70] sm:block">Here&rsquo;s what&rsquo;s happening with your events today.</p>
          </>
        )}
      </div>

      {creating ? (
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {/* These submit the form on the page (id="event-form"). The form reads which one was pressed. */}
          <button
            type="submit"
            form="event-form"
            name="intent"
            value="draft"
            aria-label="Save as Draft"
            className="flex h-10 items-center gap-2 rounded-xl border border-[#E4DAF6] bg-white px-3 text-sm font-bold text-[#14122B] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2] sm:h-11 sm:px-5"
          >
            <FileText className="size-[18px]" aria-hidden />
            <span className="hidden sm:inline">Save as Draft</span>
          </button>
          <button
            type="submit"
            form="event-form"
            name="intent"
            value="publish"
            className="flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] px-3 text-sm font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 sm:h-11 sm:px-5"
          >
            <Rocket className="size-[18px]" aria-hidden />
            <span>
              Publish<span className="hidden sm:inline"> Event</span>
            </span>
          </button>
        </div>
      ) : (
        <>
      {analytics && <AnalyticsFilterControls idPrefix="analytics-top" className="hidden items-center gap-3 md:flex" />}

      {payoutsPage && <RangeFilter idPrefix="payouts-top" className="hidden md:block" />}

      <form action="/dashboard/search" role="search" className={analytics || payoutsPage ? "hidden" : "hidden md:block"}>
        <label htmlFor="dashboard-search" className="sr-only">
          {page?.search ?? "Search events, tickets and attendees"}
        </label>
        <div className="flex h-10 w-64 items-center gap-2 rounded-xl border border-[#E4DAF6] bg-white px-3 focus-within:border-[#6D28F2] focus-within:ring-2 focus-within:ring-[#6D28F2]/25 lg:w-72">
          <Search className="size-4 shrink-0 text-[#5B5B70]" aria-hidden />
          <input
            id="dashboard-search"
            name="q"
            type="search"
            placeholder={page?.search ?? "Search events, tickets, attendees…"}
            className="w-0 min-w-0 flex-1 bg-transparent text-sm text-[#14122B] outline-none placeholder:text-[#8A86A0]"
          />
        </div>
      </form>

      <Link
        href="/dashboard/notifications"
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
              {organizer.initials}
            </span>
            <ChevronDown className="size-4 text-[#5B5B70]" aria-hidden />
          </>
        }
      >
        <div className="px-3 pb-2 pt-1.5">
          <p className="text-sm font-bold text-[#14122B]">{organizer.name}</p>
          <p className="truncate text-xs text-[#5B5B70]">{organizer.email}</p>
        </div>
        <hr className="mb-1 border-[#E4DAF6]" />
        <Link href="/dashboard/settings" className={menuItemClass}>
          <UserRound className="size-4" aria-hidden /> Profile
        </Link>
        <Link href="/dashboard/settings" className={menuItemClass}>
          <Settings className="size-4" aria-hidden /> Settings
        </Link>
        <form action={signOut}>
          <button type="submit" className={menuItemClass + " w-full"}>
            <LogOut className="size-4" aria-hidden /> Log out
          </button>
        </form>
      </PopoverMenu>
        </>
      )}
    </header>
  );
}
