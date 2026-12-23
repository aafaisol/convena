"use client";

import { ChevronDown } from "lucide-react";

import { drafts as mockDrafts, events as mockEvents, formatEventDate } from "@/lib/dashboard-data";
import { cn } from "@/lib/utils";

import { useOptionalDashboardData } from "./dashboard-data";
import { CATEGORY } from "./event-visuals";
import { menuItemClass, PopoverMenu } from "./popover-menu";

function EventThumb({ slug, size }: { slug: string; size: string }) {
  // Pages already on real data provide their events; the others still use the sample list until they are converted.
  const allEvents = useOptionalDashboardData()?.allEvents ?? [...mockEvents, ...mockDrafts];
  const event = allEvents.find((e) => e.slug === slug)!;
  const { Icon, gradient } = CATEGORY[event.category];
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-lg bg-gradient-to-br text-white ${gradient} ${size}`}>
      <Icon className="size-1/2" />
    </span>
  );
}

/** "Select Event" dropdown shared by the Tickets and Attendees pages. */
export function EventSelect({ slugs, value, onChange }: { slugs: string[]; value: string; onChange: (slug: string) => void }) {
  // Pages already on real data provide their events; the others still use the sample list until they are converted.
  const allEvents = useOptionalDashboardData()?.allEvents ?? [...mockEvents, ...mockDrafts];
  const event = allEvents.find((e) => e.slug === value)!;

  return (
    <div>
      <p className="mb-1.5 text-sm font-bold text-[#14122B]">Select Event</p>
      <PopoverMenu
        label={`Select event. Current: ${event.title}`}
        align="left"
        triggerClassName="flex w-full items-center gap-3 rounded-xl border border-[#E4DAF6] bg-white p-2.5 text-left outline-none hover:bg-[#FBF8FF] focus-visible:border-[#6D28F2] focus-visible:ring-2 focus-visible:ring-[#6D28F2]/25"
        panelClassName="w-[min(36rem,calc(100vw-2rem))]"
        trigger={
          <>
            <EventThumb slug={value} size="size-12" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-bold text-[#14122B]">{event.title}</span>
              <span className="block truncate text-sm text-[#5B5B70]">
                {formatEventDate(event.date)} &bull; {event.time}
              </span>
            </span>
            <ChevronDown className="mr-1 size-5 shrink-0 text-[#14122B]" aria-hidden />
          </>
        }
      >
        <ul>
          {slugs.map((slug) => {
            const e = allEvents.find((x) => x.slug === slug)!;
            return (
              <li key={slug}>
                <button
                  type="button"
                  aria-current={slug === value ? "true" : undefined}
                  onClick={() => onChange(slug)}
                  className={cn(menuItemClass, "gap-3 py-2", slug === value && "bg-[#F1EAFE]")}
                >
                  <EventThumb slug={slug} size="size-10" />
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{e.title}</span>
                    <span className="block truncate text-xs font-normal text-[#5B5B70]">
                      {formatEventDate(e.date)} &bull; {e.time}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </PopoverMenu>
    </div>
  );
}
