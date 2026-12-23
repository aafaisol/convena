"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  LayoutGrid,
  List,
  MapPin,
  MoreVertical,
  Play,
  Plus,
  Radio,
  Search,
  Ticket,
  Video,
  XCircle,
} from "lucide-react";

import { reviewEvents } from "@/app/actions/admin-review";
import {
  CATEGORY_CHIP, DEFAULT_CHIP,
  CATEGORY_GRADIENT, DEFAULT_GRADIENT,
  MANAGED_STATUSES,
  type ManagedEvent,
  type ManagedStatus,
} from "@/lib/admin-events-data";
import { downloadCsv } from "@/lib/csv";
import { formatNaira } from "@/lib/dashboard-data";
import { Pagination } from "@/components/dashboard/pagination";
import { menuItemClass, PopoverMenu } from "@/components/dashboard/popover-menu";
import { SelectFilter, selectWrap } from "@/components/dashboard/select-filter";
import { cn } from "@/lib/utils";

const PER_PAGE_OPTIONS = [5, 10, 25, 50] as const;

const STATUS_STYLE: Record<ManagedStatus, { cls: string; Icon: typeof Check }> = {
  "Pending Review": { cls: "bg-[#FFF1D6] text-[#9A5B00]", Icon: Clock },
  Published: { cls: "bg-[#E4F7EE] text-[#0B7A3B]", Icon: Check },
  Ongoing: { cls: "bg-[#FFF1D6] text-[#9A5B00]", Icon: Play },
  Completed: { cls: "bg-[#E4EEFF] text-[#1D4FB8]", Icon: CheckCircle2 },
  Cancelled: { cls: "bg-[#FFE3E1] text-[#B42318]", Icon: XCircle },
  Draft: { cls: "bg-[#ECEBF2] text-[#4A4862]", Icon: FileText },
};

const TABS: { value: "all" | ManagedStatus; label: string; Icon: typeof Check }[] = [
  { value: "all", label: "All Events", Icon: CalendarDays },
  { value: "Pending Review", label: "Pending Review", Icon: Clock },
  { value: "Published", label: "Published", Icon: CheckCircle2 },
  { value: "Ongoing", label: "Ongoing", Icon: Radio },
  { value: "Completed", label: "Completed", Icon: CalendarCheck },
  { value: "Cancelled", label: "Cancelled", Icon: XCircle },
];

const TIME_OPTIONS = [
  { value: "all", label: "All Time" },
  { value: "upcoming", label: "Upcoming" },
  { value: "next30", label: "Next 30 days" },
  { value: "last30", label: "Last 30 days" },
  { value: "past", label: "Past events" },
] as const;

const dateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const fmtDate = (iso: string) => (iso ? dateFmt.format(new Date(`${iso}T00:00:00Z`)) : "Date not set");

function StatusBadge({ status }: { status: ManagedStatus }) {
  const { cls, Icon } = STATUS_STYLE[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-bold whitespace-nowrap", cls)}>
      <Icon className="size-3.5" aria-hidden /> {status}
    </span>
  );
}

function Thumb({ event, className }: { event: ManagedEvent; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("grid shrink-0 place-items-center rounded-lg bg-gradient-to-br p-1.5 text-center font-extrabold leading-tight text-white", (CATEGORY_GRADIENT[event.category] ?? DEFAULT_GRADIENT), className)}
    >
      <span className="line-clamp-3 text-[0.7rem] break-words">{event.title}</span>
    </span>
  );
}

function OrganizerCell({ event }: { event: ManagedEvent }) {
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden className="hidden size-8 shrink-0 place-items-center rounded-full bg-[#F1EAFE] 2xl:grid text-[0.7rem] font-extrabold text-[#6A12B8]">
        {event.organizerInitials}
      </span>
      <span className="min-w-0 text-sm leading-snug text-[#14122B]">{event.organizer}</span>
    </span>
  );
}

function RowMenu({ event, onSet }: { event: ManagedEvent; onSet: (id: string, status: ManagedStatus, message: string) => void }) {
  return (
    <PopoverMenu
      label={`Actions for ${event.title}`}
      triggerClassName="grid size-9 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
      trigger={<MoreVertical className="size-5" aria-hidden />}
    >
      <Link href={`/admin/events/${event.id}`} className={menuItemClass}>
        View details
      </Link>
      {event.status === "Pending Review" && (
        <>
          <button type="button" className={menuItemClass} onClick={() => onSet(event.id, "Published", `${event.title} approved and published.`)}>
            Approve
          </button>
          <button type="button" className={menuItemClass} onClick={() => onSet(event.id, "Draft", `${event.title} sent back to the organizer.`)}>
            Send back to organizer
          </button>
        </>
      )}
    </PopoverMenu>
  );
}

export function AdminEvents({ initialQuery, events, today }: { initialQuery: string; events: ManagedEvent[]; today: string }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [status, setStatus] = useState<"all" | ManagedStatus>("all");
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState("all");
  const [organizer, setOrganizer] = useState("all");
  const [time, setTime] = useState("all");
  const [view, setView] = useState<"list" | "grid">("list");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState<number>(5);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState("");

  const items = events;
  const categories = useMemo(() => [...new Set(items.map((e) => e.category))].sort(), [items]);
  const organizers = useMemo(() => [...new Set(items.map((e) => e.organizer))].sort(), [items]);
  const bounds = useMemo(() => {
    const plus = (d: number) => new Date(Date.parse(`${today}T00:00:00Z`) + d * 86_400_000).toISOString().slice(0, 10);
    return { today, in30: plus(30), ago30: plus(-30) };
  }, [today]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: items.length };
    for (const s of MANAGED_STATUSES) c[s] = 0;
    for (const e of items) c[e.status]++;
    return c;
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const { today, in30, ago30 } = bounds;
    return items.filter((e) => {
      if (status !== "all" && e.status !== status) return false;
      if (category !== "all" && e.category !== category) return false;
      if (organizer !== "all" && e.organizer !== organizer) return false;
      if (time === "upcoming" && e.date < today) return false;
      if (time === "past" && e.date >= today) return false;
      if (time === "next30" && (e.date < today || e.date > in30)) return false;
      if (time === "last30" && (e.date >= today || e.date < ago30)) return false;
      if (q && !`${e.title} ${e.organizer} ${e.location} ${e.id}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, bounds, status, category, organizer, time, query]);

  const pages = Math.max(1, Math.ceil(filtered.length / perPage));
  const current = Math.min(page, pages);
  const start = (current - 1) * perPage;
  const rows = filtered.slice(start, start + perPage);

  // Any change to the filters goes back to page 1 and drops the selection.
  function change<T>(set: (value: T) => void) {
    return (value: T) => {
      set(value);
      setPage(1);
      setSelected(new Set());
      setNotice("");
    };
  }
  const setStatusF = change(setStatus);
  const setQueryF = change(setQuery);
  const setCategoryF = change(setCategory);
  const setOrganizerF = change(setOrganizer);
  const setTimeF = change(setTime);

  function run(ids: string[], change: "approve" | "send-back", message: (n: number) => string) {
    startTransition(async () => {
      const result = await reviewEvents(ids, change);
      setNotice(result.ok ? (result.changed ? message(result.changed) : "Nothing to change. Those events were already reviewed.") : result.message);
      if (result.ok) setSelected(new Set());
      router.refresh();
    });
  }
  function setEventStatus(id: string, next: ManagedStatus, message: string) {
    run([id], next === "Published" ? "approve" : "send-back", () => message);
  }

  const pageIds = rows.map((e) => e.id);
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

  const selectedEvents = items.filter((e) => selected.has(e.id));
  const pendingSelected = selectedEvents.filter((e) => e.status === "Pending Review");

  function approveSelected() {
    run(pendingSelected.map((e) => e.id), "approve", (n) => `${n} ${n === 1 ? "event" : "events"} approved and published.`);
  }

  function exportCsv() {
    const list = selectedEvents.length ? selectedEvents : filtered;
    downloadCsv(
      "convena-events.csv",
      ["Event ID", "Title", "Organizer", "Category", "Date", "Time", "Location", "Tickets sold", "Revenue (NGN)", "Status"],
      list.map((e) => [e.id, e.title, e.organizer, e.category, e.date, e.time, e.location, e.ticketsSold, e.revenue, e.status]),
    );
  }

  const statCards = [
    { label: "Total Events", value: counts.all, Icon: CalendarDays, tint: "bg-[#F1EAFE] text-[#6A12B8]", blob: "text-[#F1EAFE]" },
    { label: "Pending Review", value: counts["Pending Review"], Icon: Clock, tint: "bg-[#FFF1D6] text-[#C77700]", blob: "text-[#FFF1D6]" },
    { label: "Ongoing Events", value: counts.Ongoing, Icon: Play, tint: "bg-[#E4F7EE] text-[#12A150]", blob: "text-[#E4F7EE]" },
    { label: "Completed Events", value: counts.Completed, Icon: CheckCircle2, tint: "bg-[#E4F7EE] text-[#12A150]", blob: "text-[#E4F7EE]" },
  ];

  const card = "rounded-2xl border border-[#EDE5FA] bg-white shadow-[0_8px_24px_-16px_rgba(62,10,120,0.25)]";
  const checkbox = "size-5 cursor-pointer rounded accent-[#6A12B8]";

  return (
    <div className="mx-auto max-w-[96rem] space-y-5">
      <div className="flex justify-end">
        <Link
          href="/admin/events/new"
          className="inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] px-6 text-base font-semibold text-white shadow-[0_14px_28px_-14px_rgba(106,18,184,0.8)] outline-none hover:opacity-95 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2"
        >
          <Plus className="size-5" aria-hidden /> Create Event
        </Link>
      </div>

      <nav aria-label="Filter events by status" className={cn(card, "overflow-x-auto p-2")}>
        <ul className="flex min-w-max items-center gap-1">
          {TABS.map(({ value, label, Icon }) => {
            const active = status === value;
            return (
              <li key={value} className="flex-1">
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusF(value)}
                  className={cn(
                    "flex h-12 w-full items-center justify-center gap-2 rounded-xl px-3 text-[0.95rem] font-semibold whitespace-nowrap 2xl:gap-2.5 2xl:px-5 2xl:text-base outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#6D28F2]",
                    active ? "bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] text-white shadow-md" : "text-[#14122B] hover:bg-[#F6F1FD]",
                  )}
                >
                  <Icon className="size-[18px] shrink-0" aria-hidden />
                  {label}
                  <span className={cn("rounded-lg px-1.5 py-0.5 text-sm font-bold", active ? "bg-white/20 text-white" : "bg-[#F1EAFE] text-[#4A4862]")}>
                    {counts[value].toLocaleString("en-US")}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <section aria-label="Event summary" className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map(({ label, value, Icon, tint, blob }) => (
          <article key={label} className={cn(card, "relative overflow-hidden p-5")}>
            <svg aria-hidden viewBox="0 0 120 90" className={cn("pointer-events-none absolute -right-2 -bottom-2 w-28", blob)}>
              <path d="M120 0C70 6 40 30 28 90H120Z" fill="currentColor" />
            </svg>
            <div className="relative flex items-center gap-3 2xl:gap-4">
              <span aria-hidden className={cn("grid size-12 shrink-0 place-items-center rounded-2xl 2xl:size-14", tint)}>
                <Icon className="size-6 2xl:size-7" strokeWidth={1.75} />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-semibold text-[#14122B]">{label}</h2>
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <p className="text-2xl font-extrabold tracking-tight text-[#14122B] 2xl:text-3xl">{value.toLocaleString("en-US")}</p>
                </div>
              </div>
            </div>
          </article>
        ))}
      </section>

      <section aria-label="Events" className={cn(card, "p-4 sm:p-5")}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[minmax(0,1.3fr)_repeat(4,minmax(0,1fr))_auto]">
          <div className={cn(selectWrap, "sm:col-span-2 lg:col-span-3 xl:col-span-1")}>
            <Search className="size-4 shrink-0 text-[#5B5B70]" aria-hidden />
            <label htmlFor="admin-events-q" className="sr-only">
              Search events
            </label>
            <input
              id="admin-events-q"
              type="search"
              value={query}
              onChange={(e) => setQueryF(e.target.value)}
              placeholder="Search events…"
              className="w-0 min-w-0 flex-1 bg-transparent outline-none placeholder:text-[#8A86A0]"
            />
          </div>
          <FilterSelect id="admin-events-cat" label="Category" value={category} onChange={setCategoryF} all="All Categories" options={categories} />
          <FilterSelect id="admin-events-status" label="Status" value={status} onChange={(v) => setStatusF(v as "all" | ManagedStatus)} all="All Statuses" options={MANAGED_STATUSES} />
          <FilterSelect id="admin-events-org" label="Organizer" value={organizer} onChange={setOrganizerF} all="All Organizers" options={organizers} />
          <SelectFilter idPrefix="admin-events" label="Time" Icon={CalendarDays} value={time} onChange={setTimeF} options={TIME_OPTIONS} />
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
            {pendingSelected.length > 0 && (
              <button type="button" onClick={approveSelected} className="rounded-lg bg-[#6A12B8] px-3 py-1.5 font-bold text-white outline-none hover:bg-[#5A0FA0] focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-1">
                Approve {pendingSelected.length} pending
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
            <p className="text-lg font-bold text-[#14122B]">No events match your filters</p>
            <p className="mt-1 text-sm text-[#5B5B70]">Try a different search or clear a filter.</p>
          </div>
        ) : (
          <>
          {view === "list" && (
          <div className="mt-4 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[58rem] text-left text-sm">
              <caption className="sr-only">Events on Convena</caption>
              <thead>
                <tr className="bg-[#F6F1FD] text-[#14122B]">
                  <th scope="col" className="w-12 rounded-l-lg px-3 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select all events on this page"
                      checked={allOnPage}
                      ref={(el) => {
                        if (el) el.indeterminate = someOnPage && !allOnPage;
                      }}
                      onChange={togglePage}
                      className={checkbox}
                    />
                  </th>
                  {["Event", "Organizer", "Category", "Date", "Location", "Tickets Sold", "Revenue", "Status"].map((h) => (
                    <th key={h} scope="col" className="px-2.5 py-3 font-bold">
                      {h}
                    </th>
                  ))}
                  <th scope="col" className="rounded-r-lg px-3 py-3 text-right font-bold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE5FA]">
                {rows.map((e) => (
                  <tr key={e.id} className={cn(selected.has(e.id) && "bg-[#FBF8FF]")}>
                    <td className="px-2.5 py-3.5">
                      <input type="checkbox" aria-label={`Select ${e.title}`} checked={selected.has(e.id)} onChange={() => toggleOne(e.id)} className={checkbox} />
                    </td>
                    <td className="px-2.5 py-3.5">
                      <div className="flex min-w-[9.5rem] items-center gap-3">
                        <Thumb event={e} className="h-12 w-14 overflow-hidden text-[0.55rem]" />
                        <div className="min-w-0">
                          <Link href={`/admin/events/${e.id}`} className="font-bold text-[#14122B] outline-none hover:text-[#6A12B8] focus-visible:underline">
                            {e.title}
                          </Link>
                          <p className="line-clamp-2 text-xs leading-snug text-[#5B5B70]">{e.description}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-2.5 py-3.5">
                      <div className="min-w-[8rem]">
                        <OrganizerCell event={e} />
                      </div>
                    </td>
                    <td className="px-2.5 py-3.5">
                      <span className={cn("inline-block rounded-full px-3 py-1.5 text-center text-xs leading-tight font-semibold", (CATEGORY_CHIP[e.category] ?? DEFAULT_CHIP))}>{e.category}</span>
                    </td>
                    <td className="px-2.5 py-3.5 whitespace-nowrap">
                      <span className="flex items-start gap-2">
                        <CalendarDays className="mt-0.5 hidden size-4 shrink-0 text-[#5B5B70] 2xl:block" aria-hidden />
                        <span className="leading-snug">
                          {fmtDate(e.date)}
                          <br />
                          <span className="text-[#5B5B70]">{e.time}</span>
                        </span>
                      </span>
                    </td>
                    <td className="px-2.5 py-3.5 whitespace-nowrap">
                      <span className="flex items-center gap-1.5">
                        {e.location === "Virtual" ? <Video className="hidden size-4 text-[#5B5B70] 2xl:block" aria-hidden /> : <MapPin className="hidden size-4 text-[#5B5B70] 2xl:block" aria-hidden />}
                        {e.location}
                      </span>
                    </td>
                    <td className="px-2.5 py-3.5 font-semibold whitespace-nowrap text-[#14122B]">{e.ticketsSold.toLocaleString("en-US")}</td>
                    <td className="px-2.5 py-3.5 font-bold whitespace-nowrap text-[#14122B]">{formatNaira(e.revenue)}</td>
                    <td className="px-2.5 py-3.5">
                      <StatusBadge status={e.status} />
                    </td>
                    <td className="px-2.5 py-3.5 text-right">
                      <RowMenu event={e} onSet={setEventStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
          {/* Phones always get cards; the table needs more width than they have. */}
          <ul className={cn("mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-3", view === "list" && "md:hidden")}>
            {rows.map((e) => (
              <li key={e.id} className={cn("rounded-xl border p-4", selected.has(e.id) ? "border-[#6D28F2] bg-[#FBF8FF]" : "border-[#EDE5FA]")}>
                <div className="flex items-start gap-3">
                  <input type="checkbox" aria-label={`Select ${e.title}`} checked={selected.has(e.id)} onChange={() => toggleOne(e.id)} className={cn(checkbox, "mt-1")} />
                  <Thumb event={e} className="h-16 w-24" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/admin/events/${e.id}`} className="font-bold text-[#14122B] outline-none hover:text-[#6A12B8] focus-visible:underline">
                      {e.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-[#5B5B70]">{e.organizer}</p>
                  </div>
                  <RowMenu event={e} onSet={setEventStatus} />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", (CATEGORY_CHIP[e.category] ?? DEFAULT_CHIP))}>{e.category}</span>
                  <StatusBadge status={e.status} />
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                  <div>
                    <dt className="text-xs text-[#5B5B70]">Date</dt>
                    <dd className="font-medium">
                      {fmtDate(e.date)}, {e.time}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#5B5B70]">Location</dt>
                    <dd className="font-medium">{e.location}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#5B5B70]">Tickets sold</dt>
                    <dd className="inline-flex items-center gap-1.5 font-semibold">
                      <Ticket className="size-3.5 text-[#5B5B70]" aria-hidden /> {e.ticketsSold.toLocaleString("en-US")}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#5B5B70]">Revenue</dt>
                    <dd className="font-bold">{formatNaira(e.revenue)}</dd>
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
              ? "Showing 0 events"
              : `Showing ${(start + 1).toLocaleString("en-US")} – ${(start + rows.length).toLocaleString("en-US")} of ${filtered.length.toLocaleString("en-US")} events`}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <div className={cn(selectWrap, "h-10 w-36")}>
              <label className="sr-only" htmlFor="admin-events-per">
                Events per page
              </label>
              <select
                id="admin-events-per"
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
              <svg aria-hidden viewBox="0 0 24 24" className="pointer-events-none absolute right-3 size-4 text-[#5B5B70]" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </div>
            <Pagination page={current} pages={pages} onChange={setPage} />
          </div>
        </div>
      </section>
    </div>
  );
}

function FilterSelect({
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
  options: readonly string[];
}) {
  return (
    <div className={selectWrap}>
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="w-full min-w-0 cursor-pointer appearance-none bg-transparent pr-6 outline-none">
        <option value="all">{all}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <svg aria-hidden viewBox="0 0 24 24" className="pointer-events-none absolute right-3 size-4 text-[#5B5B70]" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  );
}
