"use client";

import { useState } from "react";
import Link from "next/link";
import { ChartLine, MoreVertical, ChartPie, Pencil, Plus, Ticket, TicketCheck, Users, Wallet, type LucideIcon } from "lucide-react";

import { formatEventDate, formatNaira, type TicketStatus } from "@/lib/dashboard-data";
import { cn } from "@/lib/utils";

import { useDashboardData } from "./dashboard-data";
import { EventSelect } from "./event-select";
import { CheckIns, type CheckInOverrides } from "./check-ins";
import { SalesOrders } from "./sales-orders";
import { menuItemClass, PopoverMenu } from "./popover-menu";
import { TicketPreview } from "./ticket-preview";

const SECTIONS = ["Ticket Types", "Sales & Orders", "Check-ins"] as const;
type Section = (typeof SECTIONS)[number];

const ROW_ICON: Record<"general" | "premium", LucideIcon> = { general: Ticket, premium: TicketCheck };

const STATUS_STYLE: Record<TicketStatus, string> = {
  Active: "bg-[#D3F2E2] text-[#0B7A3B]",
  Paused: "bg-[#FFF1D6] text-[#9A5B00]",
  "Sold out": "bg-[#FFE3E1] text-[#B42318]",
  Draft: "bg-[#ECEBF2] text-[#4A4862]",
};

function codeFor(slug: string) {
  let h = 7;
  for (const ch of slug) h = (h * 31 + ch.charCodeAt(0)) % 900000;
  return `CNV-${String(h + 100000)}`;
}

export function TicketsView({ initialSlug, initialSection }: { initialSlug?: string; initialSection?: string } = {}) {
  const [section, setSection] = useState<Section>(initialSection === "check-ins" ? "Check-ins" : initialSection === "sales" ? "Sales & Orders" : "Ticket Types");
  const { ticketEvents, allEvents } = useDashboardData();
  const [slug, setSlug] = useState(ticketEvents.find((t) => t.slug === initialSlug)?.slug ?? ticketEvents[0]?.slug ?? "");
  const [checkIns, setCheckIns] = useState<CheckInOverrides>({});

  const entry = ticketEvents.find((t) => t.slug === slug);
  const event = allEvents.find((e) => e.slug === slug);
  const types = entry?.types ?? [];

  const total = types.reduce((n, t) => n + t.quantity, 0);
  const sold = types.reduce((n, t) => n + t.sold, 0);
  const revenue = types.reduce((n, t) => n + t.sold * t.price, 0);
  const rate = total ? Math.round((sold / total) * 100) : 0;

  const cards: { label: string; value: string; Icon: LucideIcon; card: string; icon: string }[] = [
    { label: "Total Tickets", value: total.toLocaleString("en-US"), Icon: Ticket, card: "bg-[#F1EAFE]", icon: "text-[#6D28F2]" },
    { label: "Tickets Sold", value: sold.toLocaleString("en-US"), Icon: TicketCheck, card: "bg-[#FFEFE6]", icon: "text-[#F0524D]" },
    { label: "Total Revenue", value: formatNaira(revenue), Icon: Users, card: "bg-[#E4F7EE]", icon: "text-[#12A150]" },
    { label: "Sales Rate", value: `${rate}%`, Icon: ChartPie, card: "bg-[#F1EAFE]", icon: "text-[#6D28F2]" },
  ];

  if (!entry || !event) {
    return (
      <div className="mx-auto max-w-[96rem]">
        <section aria-label="Tickets" className="rounded-2xl border border-dashed border-[#D9CCF2] bg-white px-6 py-16 text-center">
          <span aria-hidden className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#F1EAFE] text-[#6D28F2]">
            <Ticket className="size-7" />
          </span>
          <h2 className="mt-5 text-xl font-extrabold text-[#14122B]">No events to sell tickets for yet</h2>
          <p className="mx-auto mt-2 max-w-md text-[#5B5B70]">Create an event first. Its ticket types, sales and check-ins will show up here.</p>
          <Link href="/dashboard/events/new" className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] px-5 font-bold text-white outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2">
            <Plus className="size-5" aria-hidden /> Create Event
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[96rem] space-y-6">
      {section === "Ticket Types" && (
      <section aria-label={`Ticket summary for ${event.title}`} className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:max-[1399px]:grid-cols-2 min-[1400px]:grid-cols-4">
        {cards.map(({ label, value, Icon, card, icon }) => (
          <article key={label} className={`flex items-center gap-4 rounded-2xl p-5 ${card}`}>
            <Icon aria-hidden className={`size-9 shrink-0 ${icon}`} strokeWidth={1.75} />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[#14122B]">{label}</h2>
              <p className="mt-1 whitespace-nowrap text-3xl font-extrabold min-[1400px]:text-2xl 2xl:text-3xl tracking-tight text-[#14122B]">{value}</p>
            </div>
          </article>
        ))}
      </section>
      )}

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-[#E4DAF6]">
        <div role="group" aria-label="Tickets sections" className="-mb-px flex flex-wrap gap-x-6 sm:gap-x-8">
          {SECTIONS.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={section === s}
              onClick={() => setSection(s)}
              className={cn(
                "border-b-[3px] pb-3 text-sm font-bold outline-none transition-colors focus-visible:rounded focus-visible:ring-2 focus-visible:ring-[#6D28F2]",
                section === s ? "border-[#6D28F2] text-[#6D28F2]" : "border-transparent text-[#4A4862] hover:text-[#14122B]",
              )}
            >
              {s}
            </button>
          ))}
        </div>
        <Link
          href={`/dashboard/tickets/new?event=${slug}`}
          className="mb-2 inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#6D28F2] to-[#8B2BE0] px-5 text-sm font-bold text-white outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2"
        >
          <Plus className="size-5" aria-hidden /> Create Ticket Type
        </Link>
      </div>

      {section === "Sales & Orders" ? (
        <SalesOrders slug={slug} onSlugChange={setSlug} />
      ) : section === "Check-ins" ? (
        <CheckIns slug={slug} onSlugChange={setSlug} overrides={checkIns} setOverrides={setCheckIns} />
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-full max-w-xl">
              <EventSelect slugs={ticketEvents.map((t) => t.slug)} value={slug} onChange={setSlug} />
            </div>
            <Link
              href={`/dashboard/tickets/event/${slug}`}
              className="inline-flex h-12 items-center gap-2 rounded-xl border border-[#E4DAF6] bg-white px-5 text-sm font-bold text-[#14122B] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
            >
              <ChartLine className="size-4 text-[#6D28F2]" aria-hidden /> Ticket details &amp; settings
            </Link>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_19rem]">
            <section aria-labelledby="ticket-types-title" className="min-w-0 rounded-2xl border border-[#E4DAF6] bg-white p-5 sm:p-6">
              <h2 id="ticket-types-title" className="text-xl font-extrabold text-[#14122B]">
                Ticket Types ({types.length})
              </h2>
              <div className="relative -mx-5 mt-4 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
                <table className="w-full min-w-[44rem] text-left text-sm">
                  <caption className="sr-only">Ticket types for {event.title}</caption>
                  <thead>
                    <tr className="bg-[#F6F1FD] text-xs font-bold text-[#14122B]">
                      <th scope="col" className="rounded-l-xl px-4 py-3">Ticket Type</th>
                      <th scope="col" className="px-2 py-3">Price</th>
                      <th scope="col" className="px-2 py-3">Quantity</th>
                      <th scope="col" className="px-2 py-3">Sold</th>
                      <th scope="col" className="px-2 py-3">Sales Rate</th>
                      <th scope="col" className="px-2 py-3">Status</th>
                      <th scope="col" className="rounded-r-xl px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE8FA]">
                    {types.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-4 py-10 text-center text-[#5B5B70]">
                          No ticket types for this event yet. Use <span className="font-semibold text-[#14122B]">Create Ticket Type</span> to add one.
                        </td>
                      </tr>
                    )}
                    {types.map((t) => {
                      const Icon = ROW_ICON[t.icon];
                      const pct = t.quantity ? Math.round((t.sold / t.quantity) * 100) : 0;
                      return (
                        <tr key={t.id}>
                          <th scope="row" className="px-4 py-4 font-normal">
                            <div className="flex items-center gap-3">
                              <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6D28F2]">
                                <Icon className="size-6" />
                              </span>
                              <div className="min-w-0 max-w-[12.5rem]">
                                <p className="font-bold text-[#14122B]">{t.name}</p>
                                <p className="mt-0.5 text-xs leading-snug text-[#5B5B70]">{t.description}</p>
                              </div>
                            </div>
                          </th>
                          <td className="whitespace-nowrap px-2 py-4 font-bold text-[#14122B]">{formatNaira(t.price)}</td>
                          <td className="px-2 py-4 text-[#14122B]">{t.quantity.toLocaleString("en-US")}</td>
                          <td className="px-2 py-4 text-[#14122B]">{t.sold.toLocaleString("en-US")}</td>
                          <td className="px-2 py-4">
                            <p className="font-semibold text-[#14122B]">{pct}%</p>
                            <div
                              role="progressbar"
                              aria-label={`${t.name} sales rate`}
                              aria-valuenow={pct}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              className="mt-1.5 h-1.5 w-24 overflow-hidden rounded-full bg-[#EFE8FA]"
                            >
                              <div className="h-full rounded-full bg-gradient-to-r from-[#6D28F2] to-[#B01DC9]" style={{ width: `${pct}%` }} />
                            </div>
                          </td>
                          <td className="px-2 py-4">
                            <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${STATUS_STYLE[t.status]}`}>{t.status}</span>
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex items-center justify-end gap-1">
                              <Link
                                href={`/dashboard/tickets/${t.id}/edit`}
                                aria-label={`Edit ${t.name} ticket`}
                                className="grid size-9 place-items-center rounded-lg text-[#6A12B8] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                              >
                                <Pencil className="size-[18px]" aria-hidden />
                              </Link>
                              <PopoverMenu
                                label={`More actions for ${t.name} ticket`}
                                triggerClassName="grid size-9 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                                trigger={<MoreVertical className="size-[18px]" aria-hidden />}
                              >
                                <Link href={`/dashboard/orders?ticket=${t.id}`} className={menuItemClass}>
                                  <Wallet className="size-4" aria-hidden /> View orders
                                </Link>
                                <Link href={`/dashboard/attendees?ticket=${t.id}`} className={menuItemClass}>
                                  <Users className="size-4" aria-hidden /> View attendees
                                </Link>
                              </PopoverMenu>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <aside aria-labelledby="ticket-preview-title" className="min-w-0 rounded-2xl border border-[#E4DAF6] bg-white p-5 sm:p-6">
              <h2 id="ticket-preview-title" className="text-xl font-extrabold text-[#14122B]">
                Ticket Preview
              </h2>
              <div className="mx-auto mt-4 max-w-sm">
                <TicketPreview title={event.title} date={formatEventDate(event.date)} time={event.time} venue={entry.venue} code={codeFor(slug)} />
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
