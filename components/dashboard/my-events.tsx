"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, MoreVertical, Pencil } from "lucide-react";

import { formatEventDate, formatNaira } from "@/lib/dashboard-data";
import { cn } from "@/lib/utils";

import { useDashboardData } from "./dashboard-data";
import { CalendarDays } from "lucide-react";
import { EmptyState } from "./empty-state";
import { CATEGORY, STATUS_STYLE } from "./event-visuals";
import { menuItemClass, PopoverMenu } from "./popover-menu";

const VISIBLE_ROWS = 3;
const FILTERS = ["All", "Upcoming", "Ongoing", "Completed"] as const;
type Filter = (typeof FILTERS)[number];

export function MyEvents() {
  const { events } = useDashboardData();
  const [filter, setFilter] = useState<Filter>("All");

  const count = (f: Filter) => (f === "All" ? events.length : events.filter((e) => e.status === f).length);
  const matching = filter === "All" ? events : events.filter((e) => e.status === filter);
  const rows = matching.slice(0, VISIBLE_ROWS);

  if (events.length === 0) {
    return (
      <div className="min-w-0">
        <EmptyState
          Icon={CalendarDays}
          title="No events yet"
          text="Create your first event and it will show up here with its sales."
          href="/dashboard/events/new"
          cta="Create an event"
        />
      </div>
    );
  }

  return (
    <section aria-labelledby="my-events-title" className="min-w-0 rounded-2xl border border-[#E4DAF6] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="my-events-title" className="text-lg font-extrabold text-[#14122B]">
          My Events
        </h2>
        <div role="group" aria-label="Filter events by status" className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-bold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-1",
                filter === f ? "bg-[#6D28F2] text-white" : "bg-[#F1EAFE] text-[#5B1FD1] hover:bg-[#E6DAFC]",
              )}
            >
              {f} <span className="opacity-75">({count(f)})</span>
            </button>
          ))}
        </div>
      </div>

      <div className="relative -mx-5 mt-4 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <caption className="sr-only">Your events, filtered by {filter.toLowerCase()}</caption>
          <thead>
            <tr className="border-b border-[#EFE8FA] text-xs font-semibold text-[#5B5B70]">
              <th scope="col" className="pb-3 pr-3 font-semibold">Event</th>
              <th scope="col" className="pb-3 pr-3 font-semibold">Date</th>
              <th scope="col" className="pb-3 pr-3 font-semibold">Tickets Sold</th>
              <th scope="col" className="pb-3 pr-3 font-semibold">Revenue</th>
              <th scope="col" className="pb-3 pr-3 font-semibold">Status</th>
              <th scope="col" className="pb-3 text-right font-semibold"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE8FA]">
            {rows.map((event) => {
              const { Icon, gradient } = CATEGORY[event.category];
              const pct = event.capacity > 0 ? Math.min(100, Math.round((event.sold / event.capacity) * 100)) : 0;
              return (
                <tr key={event.slug}>
                  <th scope="row" className="py-3 pr-3 font-normal">
                    <div className="flex items-center gap-3">
                      <span aria-hidden className={`grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white ${gradient}`}>
                        <Icon className="size-5" />
                      </span>
                      <span className="font-bold text-[#14122B]">{event.title}</span>
                    </div>
                  </th>
                  <td className="whitespace-nowrap py-3 pr-3 text-[#4A4862]">{formatEventDate(event.date)}</td>
                  <td className="py-3 pr-3">
                    <span className="font-bold text-[#14122B]">{event.sold.toLocaleString("en-US")}</span>
                    <span className="text-[#5B5B70]"> / {event.capacity > 0 ? event.capacity.toLocaleString("en-US") : "\u221E"}</span>
                    <div
                      role="progressbar"
                      aria-label={`${event.title} tickets sold`}
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="mt-1.5 h-1.5 w-24 overflow-hidden rounded-full bg-[#EFE8FA]"
                    >
                      <div className="h-full rounded-full bg-gradient-to-r from-[#6D28F2] to-[#B01DC9]" style={{ width: `${pct}%` }} />
                    </div>
                  </td>
                  <td className="whitespace-nowrap py-3 pr-3 font-bold text-[#14122B]">{formatNaira(event.revenue)}</td>
                  <td className="py-3 pr-3">
                    <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_STYLE[event.status]}`}>{event.status}</span>
                  </td>
                  <td className="py-3 text-right">
                    <PopoverMenu
                      label={`Actions for ${event.title}`}
                      triggerClassName="grid size-9 place-items-center rounded-lg text-[#5B5B70] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                      trigger={<MoreVertical className="size-5" aria-hidden />}
                    >
                      <Link href={`/dashboard/events/${event.slug}`} className={menuItemClass}>
                        <Eye className="size-4" aria-hidden /> View
                      </Link>
                      <Link href={`/dashboard/events/${event.slug}/edit`} className={menuItemClass}>
                        <Pencil className="size-4" aria-hidden /> Edit
                      </Link>
                    </PopoverMenu>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-[#5B5B70]" aria-live="polite">
          Showing {rows.length} of {matching.length}
        </p>
        <Link href="/dashboard/events" className="rounded font-semibold text-[#6D28F2] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
          View all events
        </Link>
      </div>
    </section>
  );
}
