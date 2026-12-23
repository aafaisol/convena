"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUp,
  CalendarDays,
  Check,
  CircleAlert,
  CircleX,
  Crown,
  Download,
  GraduationCap,
  LayoutGrid,
  List,
  MoreVertical,
  QrCode,
  ScanLine,
  Search,
  Sparkles,
  Ticket,
  TicketCheck,
  Users,
  UsersRound,
  Zap,
} from "lucide-react";

import { ADMIN_RANGES, type AdminRangeKey } from "@/lib/admin-data";
import {
  CHECKIN_STATUSES,
  TICKET_CATEGORIES,
  type CheckinMethod,
  type CheckinStatus,
  type CheckinTrendPoint,
  type ManagedCheckin,
} from "@/lib/admin-checkins-data";
import { CATEGORY_GRADIENT, DEFAULT_GRADIENT } from "@/lib/admin-events-data";
import { downloadCsv } from "@/lib/csv";
import type { AdminCheckinsData } from "@/lib/admin-queries-types";
import { AdminEmpty } from "./admin-empty";
import { Pagination } from "@/components/dashboard/pagination";
import { menuItemClass, PopoverMenu } from "@/components/dashboard/popover-menu";
import { SelectFilter, selectWrap } from "@/components/dashboard/select-filter";
import { cn } from "@/lib/utils";

import { CheckinTrendChart } from "./checkin-trend-chart";

const PER_PAGE_OPTIONS = [10, 25, 50, 100] as const;

const TIME_OPTIONS = [
  { value: "all", label: "All Time" },
  { value: "today", label: "Today" },
  { value: "last7", label: "Last 7 days" },
  { value: "last30", label: "Last 30 days" },
] as const;

const dateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const timeFmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" });
const fmtDay = (day: string) => (day ? dateFmt.format(new Date(`${day}T00:00:00Z`)) : "Date not set");
const fmtDate = (iso: string) => dateFmt.format(new Date(`${iso}:00Z`));
const fmtTime = (iso: string) => timeFmt.format(new Date(`${iso}:00Z`));
const boundsFor = (today: string) => {
  const dayPlus = (days: number) => new Date(Date.parse(`${today}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
  return { today, last7: dayPlus(-6), last30: dayPlus(-29) };
};

const card = "rounded-2xl border border-[#EDE5FA] bg-white shadow-[0_8px_24px_-16px_rgba(62,10,120,0.25)]";

const TYPE_ICON: Record<string, typeof Ticket> = {
  VIP: Crown,
  Student: GraduationCap,
  "Early Bird": Zap,
  "Group Pass": Users,
  "Workshop Add-on": Sparkles,
};
const typeLabel = (name: string) => (name === "General Access" ? "General" : name);

function TypeChip({ name }: { name: string }) {
  const Icon = TYPE_ICON[name] ?? Ticket;
  const early = name === "Early Bird";
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap", early ? "bg-[#FFF1D6] text-[#9A5B00]" : "bg-[#F1EAFE] text-[#5B1FD1]")}>
      <Icon className="size-3.5" aria-hidden /> {typeLabel(name)}
    </span>
  );
}

function StatusBadge({ status }: { status: CheckinStatus }) {
  const ok = status === "Checked In";
  const Icon = ok ? Check : CircleX;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap", ok ? "bg-[#E4F7EE] text-[#0B7A3B]" : "bg-[#FFE3E1] text-[#B42318]")}>
      <Icon className="size-3.5" aria-hidden /> {status}
    </span>
  );
}

function Method({ method }: { method: CheckinMethod }) {
  const Icon = method === "QR Code" ? QrCode : CircleAlert;
  return (
    <span className={cn("inline-flex items-center gap-2 whitespace-nowrap", method === "Manual" && "text-[#9A5B00]")}>
      <Icon className="size-4 shrink-0" aria-hidden /> {method}
    </span>
  );
}

function RowMenu({ c }: { c: ManagedCheckin }) {
  return (
    <PopoverMenu
      label={`Actions for ticket ${c.id}`}
      triggerClassName="grid size-9 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
      trigger={<MoreVertical className="size-5" aria-hidden />}
    >
      <Link href={`/admin/check-ins/${c.id}`} className={menuItemClass}>
        View check-in
      </Link>
    </PopoverMenu>
  );
}

function Attendee({ c }: { c: ManagedCheckin }) {
  return (
    <span className="flex min-w-[10rem] items-center gap-2.5">
      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-[#F1EAFE] text-xs font-extrabold text-[#6A12B8]">
        {c.initials}
      </span>
      <span className="min-w-0">
        <span className="block font-bold text-[#14122B]">{c.attendee}</span>
        <span className="block max-w-[11rem] truncate text-xs text-[#5B5B70]" title={c.email}>
          {c.email}
        </span>
      </span>
    </span>
  );
}

function TrendCard({ trend }: { trend: Record<AdminRangeKey, CheckinTrendPoint[]> }) {
  const [range, setRange] = useState<AdminRangeKey>("30");
  return (
    <section aria-labelledby="checkin-trend-title" className={cn(card, "p-5 sm:p-6")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="checkin-trend-title" className="text-xl font-extrabold text-[#14122B]">
          Check-in Trend
        </h2>
        <div className="w-40">
          <SelectFilter idPrefix="checkin-trend" label="Trend range" Icon={CalendarDays} value={range} onChange={(v) => setRange(v as AdminRangeKey)} options={ADMIN_RANGES.map(({ value, label }) => ({ value, label }))} />
        </div>
      </div>
      <div className="mt-4">
        <CheckinTrendChart key={range} data={trend[range]} />
      </div>
    </section>
  );
}

function StatusCard({ checkedIn, failed, totalAttendees }: { checkedIn: number; failed: number; totalAttendees: number }) {
  const TOTAL_ATTENDEES = Math.max(1, totalAttendees);
  const R = 62;
  const C = 2 * Math.PI * R;
  const segments = [
    { name: "Checked In", value: checkedIn, color: "#6A12B8" },
    { name: "Failed / Invalid", value: failed, color: "#F472B6" },
  ];
  let offset = 0;
  return (
    <section aria-labelledby="checkin-status-title" className={cn(card, "p-5 sm:p-6")}>
      <h2 id="checkin-status-title" className="text-xl font-extrabold text-[#14122B]">
        Check-in Status
      </h2>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-6">
        <div className="relative size-44 shrink-0">
          <svg viewBox="0 0 160 160" aria-hidden className="size-full -rotate-90">
            <circle cx="80" cy="80" r={R} fill="none" stroke="#EFE7FB" strokeWidth="22" />
            {segments.map((s) => {
              const len = (s.value / TOTAL_ATTENDEES) * C;
              const el = <circle key={s.name} cx="80" cy="80" r={R} fill="none" stroke={s.color} strokeWidth="22" strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`} strokeDashoffset={-offset} />;
              offset += len;
              return el;
            })}
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="text-xl font-extrabold text-[#14122B]">{totalAttendees.toLocaleString("en-US")}</p>
              <p className="text-xs text-[#4A4862]">Total Tickets</p>
            </div>
          </div>
        </div>
        <ul className="min-w-[13rem] flex-1 space-y-4" aria-label="Check-ins by outcome">
          {segments.map((s) => (
            <li key={s.name} className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-x-3 text-sm">
              <span aria-hidden className="size-3 rounded-full" style={{ background: s.color }} />
              <span className="truncate font-medium text-[#14122B]">{s.name}</span>
              <span className="text-right text-[#4A4862]">{((s.value / TOTAL_ATTENDEES) * 100).toFixed(1)}%</span>
              <span className="min-w-[3.5rem] text-right font-semibold text-[#14122B]">{s.value.toLocaleString("en-US")}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const DAYMS = 86_400_000;
const dayNo = (d: string) => Math.floor(Date.parse(`${d}T00:00:00Z`) / DAYMS);
const pctDelta = (cur: number, prev: number) => (prev > 0 ? Math.round(((cur - prev) / prev) * 1000) / 10 : null);

export function AdminCheckins({ initialQuery, data }: { initialQuery: string; data: AdminCheckinsData }) {
  const BOUNDS = useMemo(() => boundsFor(data.today), [data.today]);
  const CHECKIN_EVENTS = data.events;
  const TOTAL_ATTENDEES = Math.max(1, data.totalAttendees);
  const [event, setEvent] = useState("all");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [time, setTime] = useState("all");
  const [query, setQuery] = useState(initialQuery);
  const [view, setView] = useState<"list" | "grid">("list");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState<number>(10);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState("");

  const items = data.checkins;

  const totals = useMemo(() => {
    let failed = 0;
    for (const c of items) if (c.status === "Failed") failed++;
    return { failed, checkedIn: items.length - failed };
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((c) => {
      if (event !== "all" && c.eventId !== event) return false;
      if (type !== "all" && c.ticketCategory !== type) return false;
      if (status !== "all" && c.status !== status) return false;
      const day = c.checkedAt.slice(0, 10);
      if (time === "today" && day < BOUNDS.today) return false;
      if (time === "last7" && day < BOUNDS.last7) return false;
      if (time === "last30" && day < BOUNDS.last30) return false;
      if (q && !`${c.id} ${c.attendee} ${c.email} ${c.eventTitle}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, event, type, status, time, query]);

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
  const setTypeF = change(setType);
  const setStatusF = change(setStatus);
  const setTimeF = change(setTime);
  const setQueryF = change(setQuery);

  const pageIds = rows.map((c) => c.id);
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

  function exportCsv() {
    const list = selected.size ? items.filter((c) => selected.has(c.id)) : filtered;
    downloadCsv(
      "convena-check-ins.csv",
      ["Ticket", "Attendee", "Email", "Event", "Event date", "Ticket type", "Method", "Status", "Checked in at"],
      list.map((c) => [c.id, c.attendee, c.email, c.eventTitle, c.eventDate, c.ticketType, c.method, c.status, c.checkedAt.replace("T", " ")]),
    );
  }

  const trend = useMemo(() => {
    const t = dayNo(data.today);
    const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    const build = (days: number): CheckinTrendPoint[] => {
      const out = Array.from({ length: days }, (_, i) => ({ label: fmt.format(new Date((t - days + 1 + i) * DAYMS)), checkIns: 0 }));
      for (const c of items) {
        if (c.status !== "Checked In") continue;
        const i = dayNo(c.checkedAt.slice(0, 10)) - (t - days + 1);
        if (i >= 0 && i < days) out[i].checkIns += 1;
      }
      return out;
    };
    return { "7": build(7), "30": build(30), "90": build(90) } as Record<AdminRangeKey, CheckinTrendPoint[]>;
  }, [items, data.today]);
  const windowDelta = useMemo(() => {
    const t = dayNo(data.today);
    const inWin = (c: ManagedCheckin, a: number, b: number) => {
      const d = dayNo(c.checkedAt.slice(0, 10));
      return d >= a && d <= b;
    };
    return pctDelta(items.filter((c) => inWin(c, t - 29, t)).length, items.filter((c) => inWin(c, t - 59, t - 30)).length);
  }, [items, data.today]);
  const scans = Math.max(1, items.length);
  const successRate = ((totals.checkedIn / scans) * 100).toFixed(1);
  const failRate = ((totals.failed / scans) * 100).toFixed(1);
  const statCards = [
    { label: "Total Check-ins", value: items.length.toLocaleString("en-US"), pill: windowDelta === null ? "" : `${windowDelta >= 0 ? "+" : ""}${windowDelta}%`, up: windowDelta !== null, Icon: UsersRound, tile: "bg-[#F1EAFE] text-[#6A12B8]", blob: "text-[#F1EAFE]", pillCls: "bg-[#D3F2E2] text-[#0B7A3B]", suffix: windowDelta === null ? "No earlier check-ins to compare with" : "last 30 days vs. the 30 before" },
    { label: "Tickets Validated", value: totals.checkedIn.toLocaleString("en-US"), pill: `${successRate}% success rate`, up: false, Icon: TicketCheck, tile: "bg-[#E4F7EE] text-[#0B7A3B]", blob: "text-[#E4F7EE]", pillCls: "bg-[#D3F2E2] text-[#0B7A3B]", suffix: "" },
    { label: "Total Attendees", value: data.totalAttendees.toLocaleString("en-US"), pill: "", up: false, Icon: ScanLine, tile: "bg-[#FFF1D6] text-[#B86E00]", blob: "text-[#FFF1D6]", pillCls: "bg-[#D3F2E2] text-[#0B7A3B]", suffix: "Tickets issued across all events" },
    { label: "Failed Check-ins", value: totals.failed.toLocaleString("en-US"), pill: `${failRate}% failure rate`, up: false, Icon: CircleX, tile: "bg-[#FFE3E1] text-[#B42318]", blob: "text-[#FFE3E1]", pillCls: "bg-[#FFE3E1] text-[#B42318]", suffix: "" },
  ];
  const checkbox = "size-5 cursor-pointer rounded accent-[#6A12B8]";

  if (items.length === 0) return <AdminEmpty Icon={ScanLine} title="No check-ins yet" text="Every scan at an event door, successful or not, will be listed here once check-in starts." />;

  return (
    <div className="mx-auto max-w-[96rem] space-y-5">
      <section aria-label="Check-in summary" className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map(({ label, value, pill, up, Icon, tile, blob, pillCls, suffix }) => (
          <article key={label} className={cn(card, "relative overflow-hidden p-5")}>
            <svg aria-hidden viewBox="0 0 120 90" className={cn("pointer-events-none absolute -right-2 -bottom-2 w-28", blob)}>
              <path d="M120 0C70 6 40 30 28 90H120Z" fill="currentColor" />
            </svg>
            <div className="relative flex items-center gap-3 2xl:gap-4">
              <span aria-hidden className={cn("grid size-12 shrink-0 place-items-center rounded-2xl 2xl:size-14", tile)}>
                <Icon className="size-6 2xl:size-7" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-[#14122B]">{label}</h2>
                <p className="truncate text-2xl font-extrabold tracking-tight text-[#14122B] 2xl:text-[1.65rem]">{value}</p>
              </div>
            </div>
            <p className="relative mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5B5B70]">
              {pill && (
                <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold", pillCls)}>
                  {up && <ArrowUp className="size-3" aria-hidden />}
                  {up && <span className="sr-only">Up </span>}
                  {pill}
                </span>
              )}
              {suffix}
            </p>
          </article>
        ))}
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <TrendCard trend={trend} />
        <StatusCard checkedIn={totals.checkedIn} failed={totals.failed} totalAttendees={data.totalAttendees} />
      </div>

      <section aria-label="Check-ins" className={cn(card, "p-4 sm:p-5")}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,1fr))_auto]">
          <div className={cn(selectWrap, "sm:col-span-2 lg:col-span-3 xl:col-span-1")}>
            <Search className="size-4 shrink-0 text-[#5B5B70]" aria-hidden />
            <label htmlFor="admin-checkins-q" className="sr-only">
              Search check-ins
            </label>
            <input id="admin-checkins-q" type="search" value={query} onChange={(e) => setQueryF(e.target.value)} placeholder="Search check-ins…" className="w-0 min-w-0 flex-1 bg-transparent outline-none placeholder:text-[#8A86A0]" />
          </div>
          <PlainSelect id="admin-checkins-event" label="Event" value={event} onChange={setEventF} all="All Events" options={CHECKIN_EVENTS.map((e) => ({ value: e.id, label: `${e.title} (${e.id})` }))} />
          <PlainSelect id="admin-checkins-type" label="Ticket type" value={type} onChange={setTypeF} all="All Ticket Types" options={TICKET_CATEGORIES.map((t) => ({ value: t, label: t }))} />
          <PlainSelect id="admin-checkins-status" label="Status" value={status} onChange={setStatusF} all="All Statuses" options={CHECKIN_STATUSES.map((s) => ({ value: s, label: s }))} />
          <SelectFilter idPrefix="admin-checkins" label="Checked in" Icon={CalendarDays} value={time} onChange={setTimeF} options={TIME_OPTIONS} />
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
                className={cn("grid h-9 w-11 place-items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2]", view === value ? "bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] text-white" : "text-[#4A4862] hover:bg-[#F1EAFE]")}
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
            <p className="text-lg font-bold text-[#14122B]">No check-ins match your filters</p>
            <p className="mt-1 text-sm text-[#5B5B70]">Try a different search or clear a filter.</p>
          </div>
        ) : (
          <>
            {view === "list" && (
              <div className="mt-4 hidden overflow-x-auto md:block">
                <table className="w-full min-w-[58rem] text-left text-sm">
                  <caption className="sr-only">Check-ins on Convena</caption>
                  <thead>
                    <tr className="bg-[#F6F1FD] text-[#14122B]">
                      <th scope="col" className="w-12 rounded-l-lg px-3 py-3">
                        <input
                          type="checkbox"
                          aria-label="Select all check-ins on this page"
                          checked={allOnPage}
                          ref={(el) => {
                            if (el) el.indeterminate = someOnPage && !allOnPage;
                          }}
                          onChange={togglePage}
                          className={checkbox}
                        />
                      </th>
                      {["Attendee", "Event", "Ticket Type", "Check-in Time", "Method", "Status"].map((h) => (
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
                    {rows.map((c) => (
                      <tr key={c.id} className={cn(selected.has(c.id) && "bg-[#FBF8FF]")}>
                        <td className="px-3 py-3">
                          <input type="checkbox" aria-label={`Select ticket ${c.id}`} checked={selected.has(c.id)} onChange={() => toggleOne(c.id)} className={checkbox} />
                        </td>
                        <td className="px-2 py-3">
                          <Attendee c={c} />
                        </td>
                        <td className="px-2 py-3">
                          <div className="flex min-w-[9rem] items-center gap-2.5">
                            <span aria-hidden className={cn("hidden h-10 w-12 shrink-0 rounded-md bg-gradient-to-br 2xl:block", (CATEGORY_GRADIENT[c.eventCategory] ?? DEFAULT_GRADIENT))} />
                            <span className="min-w-0">
                              <span className="line-clamp-2 leading-snug font-bold text-[#14122B]">{c.eventTitle}</span>
                              <span className="mt-0.5 flex items-center gap-1.5 text-xs text-[#5B5B70]">
                                <CalendarDays className="size-3.5 shrink-0" aria-hidden /> {fmtDay(c.eventDate)}
                              </span>
                            </span>
                          </div>
                        </td>
                        <td className="px-2 py-3">
                          <TypeChip name={c.ticketType} />
                        </td>
                        <td className="px-2 py-3 whitespace-nowrap text-[#14122B]">
                          {fmtDate(c.checkedAt)}
                          <br />
                          <span className="text-xs text-[#5B5B70]">{fmtTime(c.checkedAt)}</span>
                        </td>
                        <td className="px-2 py-3">
                          <Method method={c.method} />
                        </td>
                        <td className="px-2 py-3">
                          <StatusBadge status={c.status} />
                        </td>
                        <td className="px-2 py-3 text-right">
                          <RowMenu c={c} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {/* Phones always get cards; the table needs more width than they have. */}
            <ul className={cn("mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-3", view === "list" && "md:hidden")}>
              {rows.map((c) => (
                <li key={c.id} className={cn("rounded-xl border p-4", selected.has(c.id) ? "border-[#6D28F2] bg-[#FBF8FF]" : "border-[#EDE5FA]")}>
                  <div className="flex items-start gap-3">
                    <input type="checkbox" aria-label={`Select ticket ${c.id}`} checked={selected.has(c.id)} onChange={() => toggleOne(c.id)} className={cn(checkbox, "mt-2.5")} />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-[#14122B]">{c.attendee}</p>
                      <p className="truncate text-xs text-[#5B5B70]">{c.email}</p>
                    </div>
                    <RowMenu c={c} />
                  </div>
                  <p className="mt-3 text-sm font-bold text-[#14122B]">{c.eventTitle}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#5B5B70]">
                    <CalendarDays className="size-3.5" aria-hidden /> {fmtDay(c.eventDate)}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <TypeChip name={c.ticketType} />
                    <StatusBadge status={c.status} />
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                    <div>
                      <dt className="text-xs text-[#5B5B70]">Method</dt>
                      <dd className="font-medium">
                        <Method method={c.method} />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#5B5B70]">Checked in</dt>
                      <dd className="font-medium">
                        {fmtDate(c.checkedAt)}, {fmtTime(c.checkedAt)}
                      </dd>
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
              ? "Showing 0 check-ins"
              : `Showing ${(start + 1).toLocaleString("en-US")} – ${(start + rows.length).toLocaleString("en-US")} of ${filtered.length.toLocaleString("en-US")} check-ins`}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <div className={cn(selectWrap, "h-10 w-36")}>
              <label className="sr-only" htmlFor="admin-checkins-per">
                Check-ins per page
              </label>
              <select
                id="admin-checkins-per"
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

function PlainSelect({ id, label, value, onChange, all, options }: { id: string; label: string; value: string; onChange: (value: string) => void; all: string; options: readonly { value: string; label: string }[] }) {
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
