"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowUp,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Crown,
  Download,
  GraduationCap,
  Layers,
  LayoutGrid,
  List,
  MoreVertical,
  Pause,
  Plus,
  Search,
  Ticket,
  Users,
  Zap,
} from "lucide-react";

import { ADMIN_RANGES, type AdminRangeKey, type ActivityPoint } from "@/lib/admin-data";
import { CATEGORY_GRADIENT, DEFAULT_GRADIENT } from "@/lib/admin-events-data";
import { setTicketSales } from "@/app/actions/admin-review";
import type { AdminTicketsData } from "@/lib/admin-queries-types";
import { AdminEmpty } from "./admin-empty";
import {
  TICKET_CATEGORIES,
  TICKET_STATUSES,
  type ManagedTicket,
  type TicketCategory,
  type TicketStatus,
} from "@/lib/admin-tickets-data";
import { downloadCsv } from "@/lib/csv";
import { formatNaira } from "@/lib/dashboard-data";
import { Pagination } from "@/components/dashboard/pagination";
import { menuItemClass, PopoverMenu } from "@/components/dashboard/popover-menu";
import { SelectFilter, selectWrap } from "@/components/dashboard/select-filter";
import { cn } from "@/lib/utils";

import { ActivityChart } from "./activity-chart";

const PER_PAGE_OPTIONS = [5, 10, 25, 50] as const;

const STATUS_STYLE: Record<TicketStatus, { cls: string; Icon: typeof Check }> = {
  Active: { cls: "bg-[#E4F7EE] text-[#0B7A3B]", Icon: Check },
  Upcoming: { cls: "bg-[#E4EEFF] text-[#1D4FB8]", Icon: CalendarDays },
  Paused: { cls: "bg-[#ECEBF2] text-[#4A4862]", Icon: Pause },
  "Sold Out": { cls: "bg-[#F1EAFE] text-[#5B1FD1]", Icon: Ticket },
  Ended: { cls: "bg-[#FFF1D6] text-[#9A5B00]", Icon: Clock },
};

const CATEGORY_TILE: Record<TicketCategory, { cls: string; Icon: typeof Check }> = {
  "General Access": { cls: "bg-[#F1EAFE] text-[#6A12B8]", Icon: Users },
  VIP: { cls: "bg-[#F1EAFE] text-[#6A12B8]", Icon: Crown },
  Student: { cls: "bg-[#FBE8F6] text-[#B01DC9]", Icon: GraduationCap },
  "Early Bird": { cls: "bg-[#FFEFD9] text-[#E08A1E]", Icon: Zap },
  Others: { cls: "bg-[#E8EBFF] text-[#3B3FD6]", Icon: Ticket },
};

const short = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const full = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const d = (iso: string) => new Date(`${iso}T00:00:00Z`);
const fmtFull = (iso: string) => (iso ? full.format(d(iso)) : "Date not set");
const price = (n: number) => (n === 0 ? "Free" : formatNaira(n));
/** "Nov 10 – Jan 21", with the year on the end date when the window crosses into another year. */
function period(a: string, b: string) {
  if (!a && !b) return "On sale until the event";
  if (!a) return `Until ${fmtFull(b)}`;
  if (!b) return `From ${fmtFull(a)}`;
  const sameYear = a.slice(0, 4) === b.slice(0, 4);
  return `${short.format(d(a))} \u2013 ${sameYear ? short.format(d(b)) : fmtFull(b)}`;
}

function StatusBadge({ status }: { status: TicketStatus }) {
  const { cls, Icon } = STATUS_STYLE[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap", cls)}>
      <Icon className="size-3.5" aria-hidden /> {status}
    </span>
  );
}

function TypeTile({ t, className }: { t: ManagedTicket; className?: string }) {
  const { cls, Icon } = CATEGORY_TILE[t.category];
  return (
    <span aria-hidden className={cn("grid size-10 shrink-0 place-items-center rounded-xl", cls, className)}>
      <Icon className="size-5" />
    </span>
  );
}

function EventThumb({ t }: { t: ManagedTicket }) {
  return (
    <span aria-hidden className={cn("hidden h-9 w-12 shrink-0 rounded-md bg-gradient-to-br 2xl:block", (CATEGORY_GRADIENT[t.eventCategory] ?? DEFAULT_GRADIENT))} />
  );
}

type Action = { typeId: string; to: TicketStatus; message: string };

function RowMenu({ t, onApply }: { t: ManagedTicket; onApply: (a: Action) => void }) {
  return (
    <PopoverMenu
      label={`Actions for ${t.name}, ${t.eventTitle}`}
      triggerClassName="grid size-9 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
      trigger={<MoreVertical className="size-5" aria-hidden />}
    >
      <Link href={`/admin/tickets/${t.id}`} className={menuItemClass}>
        View details
      </Link>
      {(t.status === "Active" || t.status === "Upcoming") && (
        <button type="button" className={menuItemClass} onClick={() => onApply({ typeId: t.typeId, to: "Paused", message: `Sales paused for ${t.name} (${t.eventTitle}).` })}>
          Pause sales
        </button>
      )}
      {t.status === "Paused" && (
        <button type="button" className={menuItemClass} onClick={() => onApply({ typeId: t.typeId, to: "Active", message: `Sales resumed for ${t.name} (${t.eventTitle}).` })}>
          Resume sales
        </button>
      )}
    </PopoverMenu>
  );
}

const card = "rounded-2xl border border-[#EDE5FA] bg-white shadow-[0_8px_24px_-16px_rgba(62,10,120,0.25)]";

function TrendCard({ series }: { series: Record<AdminRangeKey, ActivityPoint[]> }) {
  const [range, setRange] = useState<AdminRangeKey>("30");
  return (
    <section aria-labelledby="trend-title" className={cn(card, "p-5 sm:p-6")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="trend-title" className="text-xl font-extrabold text-[#14122B]">
          Ticket Sales Trend
        </h2>
        <div className="w-40">
          <SelectFilter idPrefix="trend" label="Trend range" Icon={CalendarDays} value={range} onChange={(v) => setRange(v as AdminRangeKey)} options={ADMIN_RANGES.map(({ value, label }) => ({ value, label }))} />
        </div>
      </div>
      <div className="mt-4">
        <ActivityChart key={range} data={series[range]} ticketsOnly />
      </div>
    </section>
  );
}

function TypesCard({ shares, total }: { shares: { name: string; pct: number; color: string }[]; total: number }) {
  const R = 62;
  const C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <section aria-labelledby="types-title" className={cn(card, "p-5 sm:p-6")}>
      <h2 id="types-title" className="text-xl font-extrabold text-[#14122B]">
        Tickets by Type
      </h2>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-6 xl:flex-col">
        <div className="relative size-48 shrink-0">
          <svg viewBox="0 0 160 160" aria-hidden className="size-full -rotate-90">
            {shares.map((s) => {
              const len = (s.pct / 100) * C;
              const el = <circle key={s.name} cx="80" cy="80" r={R} fill="none" stroke={s.color} strokeWidth="22" strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`} strokeDashoffset={-offset} />;
              offset += len;
              return el;
            })}
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="text-xl font-extrabold text-[#14122B]">{total.toLocaleString("en-US")}</p>
              <p className="text-xs text-[#4A4862]">Tickets Sold</p>
            </div>
          </div>
        </div>
        <ul className="min-w-[13rem] flex-1 space-y-3.5 xl:w-full xl:flex-none" aria-label="Share of tickets sold by type">
          {shares.map((s) => (
            <li key={s.name} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 text-sm">
              <span aria-hidden className="size-3 rounded-full" style={{ background: s.color }} />
              <span className="truncate font-medium text-[#14122B]">{s.name}</span>
              <span className="text-right text-[#4A4862]">{s.pct}%</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function AdminTickets({ initialQuery, data }: { initialQuery: string; data: AdminTicketsData }) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [event, setEvent] = useState("all");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState(initialQuery);
  const [view, setView] = useState<"list" | "grid">("list");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState<number>(5);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState("");

  const items = data.tickets;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((t) => {
      if (event !== "all" && t.eventId !== event) return false;
      if (category !== "all" && t.category !== category) return false;
      if (status !== "all" && t.status !== status) return false;
      if (q && !`${t.name} ${t.eventTitle} ${t.organizer} ${t.id}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, event, category, status, query]);

  const pages = Math.max(1, Math.ceil(filtered.length / perPage));
  const current = Math.min(page, pages);
  const start = (current - 1) * perPage;
  const rows = filtered.slice(start, start + perPage);

  function change<T>(set: (value: T) => void) {
    return (value: T) => {
      set(value);
      setPage(1);
      setSelected(new Set());
      setNotice("");
    };
  }
  const setEventF = change(setEvent);
  const setCategoryF = change(setCategory);
  const setStatusF = change(setStatus);
  const setQueryF = change(setQuery);

  function apply(a: Action) {
    startTransition(async () => {
      const res = await setTicketSales([a.typeId], a.to === "Paused" ? "pause" : "resume");
      setNotice(res.ok ? (res.changed ? a.message : "That ticket type was already changed by someone else.") : res.message);
      router.refresh();
    });
  }

  const pageIds = rows.map((t) => t.id);
  const allOnPage = rows.length > 0 && pageIds.every((id) => selected.has(id));
  const someOnPage = pageIds.some((id) => selected.has(id));
  function togglePage() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allOnPage) pageIds.forEach((id) => next.delete(id));
      else pageIds.forEach((id) => next.add(id));
      return next;
    });
  }
  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const selectedRows = items.filter((t) => selected.has(t.id));
  const pausable = selectedRows.filter((t) => t.status === "Active" || t.status === "Upcoming");

  function pauseSelected() {
    const ids = pausable.map((t) => t.typeId);
    startTransition(async () => {
      const res = await setTicketSales(ids, "pause");
      setNotice(res.ok ? `Sales paused for ${res.changed ?? 0} ticket ${res.changed === 1 ? "type" : "types"}.` : res.message);
      setSelected(new Set());
      router.refresh();
    });
  }

  function exportCsv() {
    const list = selectedRows.length ? selectedRows : filtered;
    downloadCsv(
      "convena-tickets.csv",
      ["Ticket ID", "Ticket type", "Category", "Event", "Organizer", "Price (NGN)", "Quantity", "Sold", "Revenue (NGN)", "Status", "Sales start", "Sales end"],
      list.map((t) => [t.id, t.name, t.category, t.eventTitle, t.organizer, t.price, t.quantity, t.sold, t.revenue, t.status, t.salesStart, t.salesEnd]),
    );
  }

  const soldTotal = items.reduce((n, t) => n + t.sold, 0);
  const revenueTotal = items.reduce((n, t) => n + t.revenue, 0);
  const eventsWithTickets = new Set(items.map((t) => t.eventId)).size;
  const statCards = [
    { label: "Total Ticket Types", value: items.length.toLocaleString("en-US"), Icon: Ticket },
    { label: "Tickets Sold", value: soldTotal.toLocaleString("en-US"), Icon: Layers },
    { label: "Events with Tickets", value: eventsWithTickets.toLocaleString("en-US"), Icon: Users },
    { label: "Ticket Revenue", value: formatNaira(revenueTotal), Icon: Coins },
  ];
  const eventOptions = data.events.map((e) => ({ value: e.id, label: e.title }));
  const checkbox = "size-5 cursor-pointer rounded accent-[#6A12B8]";

  if (items.length === 0) return <AdminEmpty Icon={Ticket} title="No ticket types yet" text="Ticket types appear here once organizers create events and add tickets to them." />;

  return (
    <div className="mx-auto max-w-[96rem] space-y-5">
      <div className="flex justify-end">
        <Link
          href="/admin/tickets/new"
          className="inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] px-6 text-base font-semibold text-white shadow-[0_14px_28px_-14px_rgba(106,18,184,0.8)] outline-none hover:opacity-95 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2"
        >
          <Plus className="size-5" aria-hidden /> Create Ticket Type
        </Link>
      </div>

      <section aria-label="Ticket summary" className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map(({ label, value, Icon }) => (
          <article key={label} className={cn(card, "relative overflow-hidden p-5")}>
            <svg aria-hidden viewBox="0 0 120 90" className="pointer-events-none absolute -right-2 -bottom-2 w-28 text-[#F1EAFE]">
              <path d="M120 0C70 6 40 30 28 90H120Z" fill="currentColor" />
            </svg>
            <div className="relative flex items-center gap-3 2xl:gap-4">
              <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#F1EAFE] text-[#6A12B8] 2xl:size-14">
                <Icon className="size-6 2xl:size-7" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-[#14122B]">{label}</h2>
                <p className="truncate text-2xl font-extrabold tracking-tight text-[#14122B] xl:text-xl 2xl:text-[1.65rem]">{value}</p>
              </div>
            </div>
          </article>
        ))}
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <TrendCard series={data.sales} />
        <TypesCard shares={data.shares} total={soldTotal} />
      </div>

      <section aria-label="Ticket types" className={cn(card, "p-4 sm:p-5")}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))_auto]">
          <div className={cn(selectWrap, "sm:col-span-2 lg:col-span-1")}>
            <Search className="size-4 shrink-0 text-[#5B5B70]" aria-hidden />
            <label htmlFor="admin-tickets-q" className="sr-only">
              Search ticket types
            </label>
            <input
              id="admin-tickets-q"
              type="search"
              value={query}
              onChange={(e) => setQueryF(e.target.value)}
              placeholder="Search ticket types…"
              className="w-0 min-w-0 flex-1 bg-transparent outline-none placeholder:text-[#8A86A0]"
            />
          </div>
          <PlainSelect id="admin-tickets-event" label="Event" value={event} onChange={setEventF} all="All Events" options={eventOptions} />
          <PlainSelect id="admin-tickets-cat" label="Ticket type" value={category} onChange={setCategoryF} all="All Ticket Types" options={TICKET_CATEGORIES.map((c) => ({ value: c, label: c }))} />
          <PlainSelect id="admin-tickets-status" label="Status" value={status} onChange={setStatusF} all="All Statuses" options={TICKET_STATUSES.map((s) => ({ value: s, label: s }))} />
          <div role="group" aria-label="View" className="flex h-11 items-center gap-1 rounded-xl border border-[#E4DAF6] p-1">
            {(
              [
                ["list", List, "List view"],
                ["grid", LayoutGrid, "Grid view"],
              ] as const
            ).map(([value, Icon, label]) => (
              <button
                key={value}
                type="button"
                aria-label={label}
                aria-pressed={view === value}
                onClick={() => setView(value)}
                className={cn(
                  "grid h-9 w-11 place-items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2]",
                  view === value ? "bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] text-white" : "text-[#4A4862] hover:bg-[#F1EAFE]",
                )}
              >
                <Icon className="size-5" aria-hidden />
              </button>
            ))}
          </div>
        </div>

        <p role="status" className={cn("mt-3 text-sm font-medium text-[#0B7A3B]", !notice && "sr-only")}>
          {notice}
        </p>

        {selected.size > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-[#F1EAFE] px-4 py-2.5 text-sm">
            <span className="font-bold text-[#14122B]">{selected.size} selected</span>
            {pausable.length > 0 && (
              <button type="button" onClick={pauseSelected} className="rounded-lg bg-[#6A12B8] px-3 py-1.5 font-bold text-white outline-none hover:bg-[#5A0FA0] focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-1">
                Pause sales for {pausable.length}
              </button>
            )}
            <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-lg border border-[#D9C9F5] bg-white px-3 py-1.5 font-bold text-[#6A12B8] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
              <Download className="size-4" aria-hidden /> Export CSV
            </button>
            <button type="button" onClick={() => setSelected(new Set())} className="rounded-md font-bold text-[#4A4862] outline-none hover:text-[#14122B] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
              Clear
            </button>
          </div>
        )}

        {rows.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-[#D9C9F5] px-6 py-14 text-center">
            <p className="text-lg font-bold text-[#14122B]">No ticket types match your filters</p>
            <p className="mt-1 text-sm text-[#5B5B70]">Try a different search or clear a filter.</p>
          </div>
        ) : (
          <>
            {view === "list" && (
              <div className="mt-4 hidden overflow-x-auto md:block">
                <table className="w-full min-w-[60rem] text-left text-sm">
                  <caption className="sr-only">Ticket types on Convena</caption>
                  <thead>
                    <tr className="bg-[#F6F1FD] text-[#14122B]">
                      <th scope="col" className="w-12 rounded-l-lg px-3 py-3">
                        <input
                          type="checkbox"
                          aria-label="Select all ticket types on this page"
                          checked={allOnPage}
                          ref={(el) => {
                            if (el) el.indeterminate = someOnPage && !allOnPage;
                          }}
                          onChange={togglePage}
                          className={checkbox}
                        />
                      </th>
                      {["Ticket Type", "Event", "Price", "Quantity", "Sold", "Revenue", "Status", "Sales Period"].map((h) => (
                        <th key={h} scope="col" className="px-2 py-3 font-bold">
                          {h}
                        </th>
                      ))}
                      <th scope="col" className="rounded-r-lg px-2 py-3 text-right font-bold">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDE5FA]">
                    {rows.map((t) => (
                      <tr key={t.id} className={cn(selected.has(t.id) && "bg-[#FBF8FF]")}>
                        <td className="px-3 py-3">
                          <input type="checkbox" aria-label={`Select ${t.name}, ${t.eventTitle}`} checked={selected.has(t.id)} onChange={() => toggleOne(t.id)} className={checkbox} />
                        </td>
                        <td className="px-2 py-3">
                          <div className="flex min-w-[10.5rem] items-center gap-3">
                            <TypeTile t={t} />
                            <div className="min-w-0">
                              <Link href={`/admin/tickets/${t.id}`} className="font-bold text-[#14122B] outline-none hover:text-[#6A12B8] focus-visible:underline">
                                {t.name}
                              </Link>
                              <p className="line-clamp-2 text-xs leading-snug text-[#5B5B70]">{t.description}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-2 py-3">
                          <div className="flex min-w-[9rem] items-center gap-3">
                            <EventThumb t={t} />
                            <div className="min-w-0">
                              <p className="line-clamp-2 leading-snug font-bold text-[#14122B]">{t.eventTitle}</p>
                              <p className="mt-0.5 text-xs text-[#5B5B70]">{fmtFull(t.eventDate)}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-2 py-3 font-bold whitespace-nowrap text-[#14122B]">{price(t.price)}</td>
                        <td className="px-2 py-3 font-semibold text-[#14122B]">{t.quantity.toLocaleString("en-US")}</td>
                        <td className="px-2 py-3 font-semibold text-[#14122B]">{t.sold.toLocaleString("en-US")}</td>
                        <td className="px-2 py-3 font-bold whitespace-nowrap text-[#14122B]">{formatNaira(t.revenue)}</td>
                        <td className="px-2 py-3">
                          <StatusBadge status={t.status} />
                        </td>
                        <td className="px-2 py-3 whitespace-nowrap text-[#14122B]" title={`${fmtFull(t.salesStart)} \u2013 ${fmtFull(t.salesEnd)}`}>
                          {period(t.salesStart, t.salesEnd)}
                        </td>
                        <td className="px-2 py-3 text-right">
                          <RowMenu t={t} onApply={apply} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {/* Phones always get cards; the table needs more width than they have. */}
            <ul className={cn("mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-3", view === "list" && "md:hidden")}>
              {rows.map((t) => (
                <li key={t.id} className={cn("rounded-xl border p-4", selected.has(t.id) ? "border-[#6D28F2] bg-[#FBF8FF]" : "border-[#EDE5FA]")}>
                  <div className="flex items-start gap-3">
                    <input type="checkbox" aria-label={`Select ${t.name}, ${t.eventTitle}`} checked={selected.has(t.id)} onChange={() => toggleOne(t.id)} className={cn(checkbox, "mt-2.5")} />
                    <TypeTile t={t} />
                    <div className="min-w-0 flex-1">
                      <Link href={`/admin/tickets/${t.id}`} className="font-bold text-[#14122B] outline-none hover:text-[#6A12B8] focus-visible:underline">
                        {t.name}
                      </Link>
                      <p className="text-xs leading-snug text-[#5B5B70]">{t.eventTitle}</p>
                    </div>
                    <RowMenu t={t} onApply={apply} />
                  </div>
                  <div className="mt-3">
                    <StatusBadge status={t.status} />
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                    <div>
                      <dt className="text-xs text-[#5B5B70]">Price</dt>
                      <dd className="font-bold">{price(t.price)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#5B5B70]">Sold / quantity</dt>
                      <dd className="font-semibold">
                        {t.sold.toLocaleString("en-US")} / {t.quantity.toLocaleString("en-US")}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#5B5B70]">Revenue</dt>
                      <dd className="font-bold">{formatNaira(t.revenue)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#5B5B70]">Sales period</dt>
                      <dd className="font-medium">{period(t.salesStart, t.salesEnd)}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <p className="text-sm text-[#14122B]" aria-live="polite">
            {filtered.length === 0
              ? "Showing 0 ticket types"
              : `Showing ${(start + 1).toLocaleString("en-US")} – ${(start + rows.length).toLocaleString("en-US")} of ${filtered.length.toLocaleString("en-US")} ticket types`}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <div className={cn(selectWrap, "h-10 w-36")}>
              <label className="sr-only" htmlFor="admin-tickets-per">
                Ticket types per page
              </label>
              <select
                id="admin-tickets-per"
                value={perPage}
                onChange={(e) => {
                  setPerPage(Number(e.target.value));
                  setPage(1);
                }}
                className="w-full min-w-0 cursor-pointer appearance-none bg-transparent pr-6 outline-none"
              >
                {PER_PAGE_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n} per page
                  </option>
                ))}
              </select>
              <Chevron />
            </div>
            <Pagination page={current} pages={pages} onChange={setPage} />
          </div>
        </div>
      </section>
    </div>
  );
}

function Chevron() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="pointer-events-none absolute right-3 size-4 text-[#5B5B70]" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function PlainSelect({
  id,
  label,
  value,
  onChange,
  all,
  options,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  all: string;
  options: readonly { value: string; label: string }[];
}) {
  return (
    <div className={selectWrap}>
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="w-full min-w-0 cursor-pointer appearance-none bg-transparent pr-6 outline-none">
        <option value="all">{all}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Chevron />
    </div>
  );
}
