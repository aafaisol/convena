"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  CalendarDays,
  Clock,
  Eye,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Share2,
  Tag,
  Users,
  ArrowUpDown,
} from "lucide-react";

import { formatEventDate, formatNaira, type DashboardEvent } from "@/lib/dashboard-data";
import { cn } from "@/lib/utils";

import { ShareDialog } from "@/components/share-event";

import { useDashboardData } from "./dashboard-data";
import { CATEGORY, STATUS_STYLE } from "./event-visuals";
import { menuItemClass, PopoverMenu } from "./popover-menu";
import { Pagination } from "./pagination";
import { SelectFilter, selectWrap } from "./select-filter";

const PAGE_SIZE = 5;
const TABS = ["All Events", "Upcoming", "Ongoing", "Completed", "Drafts"] as const;
type Tab = (typeof TABS)[number];

const DATE_FILTERS = [
  { value: "all", label: "All Dates" },
  { value: "upcoming", label: "From today" },
  { value: "past", label: "Past events" },
  { value: "month", label: "This month" },
] as const;

const SORTS = [
  { value: "newest", label: "Newest First" },
  { value: "oldest", label: "Oldest First" },
  { value: "sold", label: "Most Tickets Sold" },
  { value: "revenue", label: "Highest Revenue" },
] as const;

function tabItems(tab: Tab, events: DashboardEvent[], drafts: DashboardEvent[]): DashboardEvent[] {
  if (tab === "All Events") return events;
  if (tab === "Drafts") return drafts;
  return events.filter((e) => e.status === tab);
}

export function EventsList() {
  const { events, drafts, today: MOCK_TODAY } = useDashboardData();
  const [tab, setTab] = useState<Tab>("All Events");
  const [query, setQuery] = useState("");
  const [dates, setDates] = useState<string>("all");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState<string>("newest");
  const [page, setPage] = useState(1);
  const [sharing, setSharing] = useState<DashboardEvent | null>(null);

  const categories = useMemo(
    () => [{ value: "all", label: "All Categories" }, ...[...new Set([...events, ...drafts].map((e) => e.categoryLabel))].sort().map((c) => ({ value: c, label: c }))],
    [events, drafts],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const month = MOCK_TODAY.slice(0, 7);
    const list = tabItems(tab, events, drafts).filter((e) => {
      if (q && !e.title.toLowerCase().includes(q)) return false;
      if (category !== "all" && e.categoryLabel !== category) return false;
      if (dates === "upcoming" && e.date < MOCK_TODAY) return false;
      if (dates === "past" && e.date >= MOCK_TODAY) return false;
      if (dates === "month" && !e.date.startsWith(month)) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      if (sort === "oldest") return a.date.localeCompare(b.date);
      if (sort === "sold") return b.sold - a.sold;
      if (sort === "revenue") return b.revenue - a.revenue;
      return b.date.localeCompare(a.date);
    });
  }, [tab, query, dates, category, sort, events, drafts, MOCK_TODAY]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);

  // Any change to the filters starts again from page 1.
  function change<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setPage(1);
    };
  }

  if (events.length + drafts.length === 0) {
    return (
      <section aria-label="Your events" className="rounded-2xl border border-dashed border-[#D9CCF2] bg-white px-6 py-16 text-center">
        <span aria-hidden className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#F1EAFE] text-[#6D28F2]">
          <CalendarDays className="size-7" />
        </span>
        <h2 className="mt-5 text-xl font-extrabold text-[#14122B]">You haven&rsquo;t created any events yet</h2>
        <p className="mx-auto mt-2 max-w-md text-[#5B5B70]">Create your first event, add tickets and publish it to start selling.</p>
        <Link href="/dashboard/events/new" className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] px-5 font-bold text-white outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2">
          <Plus className="size-5" aria-hidden /> Create Event
        </Link>
      </section>
    );
  }

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-[#E4DAF6]">
        <div role="group" aria-label="Filter events by status" className="-mb-px flex flex-wrap gap-x-6 sm:gap-x-8">
          {TABS.map((t) => {
            const active = tab === t;
            const n = tabItems(t, events, drafts).length;
            return (
              <button
                key={t}
                type="button"
                aria-pressed={active}
                onClick={() => change(setTab)(t)}
                className={cn(
                  "border-b-[3px] pb-3 text-sm font-bold outline-none transition-colors focus-visible:rounded focus-visible:ring-2 focus-visible:ring-[#6D28F2]",
                  active ? "border-[#6D28F2] text-[#6D28F2]" : "border-transparent text-[#4A4862] hover:text-[#14122B]",
                )}
              >
                {t} ({n})
              </button>
            );
          })}
        </div>
        <Link
          href="/dashboard/events/new"
          className="mb-2 inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#6D28F2] to-[#8B2BE0] px-5 text-sm font-bold text-white outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2"
        >
          <Plus className="size-5" aria-hidden /> Create New Event
        </Link>
      </div>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-3 lg:grid-cols-[minmax(0,1fr)_repeat(3,11rem)]">
        <form role="search" onSubmit={(e) => e.preventDefault()} className="sm:col-span-3 lg:col-span-1">
          <label htmlFor="events-search" className="sr-only">
            Search by event name
          </label>
          <div className={selectWrap}>
            <Search className="size-4 shrink-0 text-[#5B5B70]" aria-hidden />
            <input
              id="events-search"
              type="search"
              value={query}
              onChange={(e) => change(setQuery)(e.target.value)}
              placeholder="Search by event name…"
              className="w-0 min-w-0 flex-1 bg-transparent outline-none placeholder:text-[#8A86A0]"
            />
          </div>
        </form>
        <SelectFilter idPrefix="events" label="Dates" Icon={CalendarDays} value={dates} onChange={change(setDates)} options={DATE_FILTERS} />
        <SelectFilter idPrefix="events" label="Category" Icon={Tag} value={category} onChange={change(setCategory)} options={categories} />
        <SelectFilter idPrefix="events" label="Sort" Icon={ArrowUpDown} value={sort} onChange={change(setSort)} options={SORTS} />
      </div>

      <section aria-label="Events" className="mt-5 rounded-2xl border border-[#E4DAF6] bg-white">
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[56rem] text-left text-sm">
            <caption className="sr-only">
              {tab}, sorted by {SORTS.find((s) => s.value === sort)?.label.toLowerCase()}
            </caption>
            <thead>
              <tr className="bg-[#F6F1FD] text-xs font-bold text-[#14122B]">
                <th scope="col" className="rounded-tl-2xl px-5 py-3.5">Event</th>
                <th scope="col" className="px-3 py-3.5">Date &amp; Time</th>
                <th scope="col" className="px-3 py-3.5">Tickets Sold</th>
                <th scope="col" className="px-3 py-3.5">Revenue</th>
                <th scope="col" className="px-3 py-3.5">Status</th>
                <th scope="col" className="rounded-tr-2xl px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE8FA]">
              {rows.map((event) => {
                const { Icon, gradient } = CATEGORY[event.category];
                const pct = Math.round((event.sold / event.capacity) * 100);
                const href = `/dashboard/events/${event.slug}`;
                return (
                  <tr key={event.slug}>
                    <th scope="row" className="px-5 py-4 font-normal">
                      <div className="flex items-center gap-3">
                        <span aria-hidden className={`grid size-14 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white ${gradient}`}>
                          <Icon className="size-6" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-bold text-[#14122B]">{event.title}</p>
                          <span className="mt-1 inline-block rounded-md bg-[#F1EAFE] px-2 py-0.5 text-xs font-medium text-[#5B1FD1]">
                            {event.categoryLabel}
                          </span>
                        </div>
                      </div>
                    </th>
                    <td className="px-3 py-4 text-[#4A4862]">
                      <p className="flex items-center gap-2 whitespace-nowrap">
                        <CalendarDays className="size-4 shrink-0" aria-hidden /> {formatEventDate(event.date)}
                      </p>
                      <p className="mt-1.5 flex items-center gap-2 whitespace-nowrap">
                        <Clock className="size-4 shrink-0" aria-hidden /> {event.time}
                      </p>
                    </td>
                    <td className="px-3 py-4">
                      <p className="whitespace-nowrap">
                        <span className="font-bold text-[#14122B]">{event.sold.toLocaleString("en-US")}</span>
                        <span className="text-[#5B5B70]"> / {event.capacity.toLocaleString("en-US")}</span>
                      </p>
                      <div className="mt-1.5 flex items-center gap-2.5">
                        <div
                          role="progressbar"
                          aria-label={`${event.title} tickets sold`}
                          aria-valuenow={pct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          className="h-1.5 w-28 overflow-hidden rounded-full bg-[#EFE8FA]"
                        >
                          <div className="h-full rounded-full bg-gradient-to-r from-[#6D28F2] to-[#B01DC9]" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs text-[#5B5B70]">{pct}%</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 font-bold text-[#14122B]">{formatNaira(event.revenue)}</td>
                    <td className="px-3 py-4">
                      <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${STATUS_STYLE[event.status]}`}>{event.status}</span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`${href}/analytics`}
                          aria-label={`Analytics for ${event.title}`}
                          className="grid size-9 place-items-center rounded-lg text-[#6A12B8] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                        >
                          <BarChart3 className="size-[18px]" aria-hidden />
                        </Link>
                        <Link
                          href={`${href}/edit`}
                          aria-label={`Edit ${event.title}`}
                          className="grid size-9 place-items-center rounded-lg text-[#6A12B8] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                        >
                          <Pencil className="size-[18px]" aria-hidden />
                        </Link>
                        <PopoverMenu
                          label={`More actions for ${event.title}`}
                          triggerClassName="grid size-9 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                          trigger={<MoreVertical className="size-[18px]" aria-hidden />}
                        >
                          <Link href={href} className={menuItemClass}>
                            <Eye className="size-4" aria-hidden /> View details
                          </Link>
                          <Link href={`/dashboard/attendees?event=${event.slug}`} className={menuItemClass}>
                            <Users className="size-4" aria-hidden /> Attendees
                          </Link>
                          {event.status !== "Cancelled" && event.status !== "Draft" && (
                            <button type="button" onClick={() => setSharing(event)} className={menuItemClass}>
                              <Share2 className="size-4" aria-hidden /> Share event
                            </button>
                          )}
                        </PopoverMenu>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {rows.length === 0 && (
          <div className="px-5 py-14 text-center">
            <p className="font-bold text-[#14122B]">No events match your filters</p>
            <p className="mt-1 text-sm text-[#5B5B70]">Try a different search, category or date range.</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setDates("all");
                setCategory("all");
                setTab("All Events");
                setPage(1);
              }}
              className="mt-4 rounded-xl border border-[#E4DAF6] px-4 py-2 text-sm font-semibold text-[#6D28F2] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
            >
              Clear filters
            </button>
          </div>
        )}
      </section>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#5B5B70]" aria-live="polite">
          {filtered.length === 0
            ? "Showing 0 events"
            : `Showing ${start + 1}–${start + rows.length} of ${filtered.length} event${filtered.length === 1 ? "" : "s"}`}
        </p>
        <Pagination page={current} pages={pages} onChange={setPage} />
      </div>
      {sharing && <ShareDialog slug={sharing.slug} title={sharing.title} live={sharing.status !== "In review"} onClose={() => setSharing(null)} />}
    </div>
  );
}
