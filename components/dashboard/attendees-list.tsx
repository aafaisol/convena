"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Mail,
  MoreVertical,
  ScanLine,
  Search,
  Tag,
  Ticket,
  Undo2,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";

import { checkInTickets, undoCheckIn } from "@/app/actions/checkin";
import { downloadCsv } from "@/lib/csv";
import { lagosNow } from "@/lib/time";
import { formatClock, formatShortDate, type Attendee } from "@/lib/dashboard-data";
import { cn } from "@/lib/utils";

import { Avatar } from "./avatar";
import { useDashboardData } from "./dashboard-data";
import { EmptyState } from "./empty-state";
import { EventSelect } from "./event-select";
import { Pagination } from "./pagination";
import { menuItemClass, PopoverMenu } from "./popover-menu";
import { SelectFilter, selectWrap } from "./select-filter";

const PAGE_SIZE = 5;

export function AttendeesList() {
  const { events, attendees } = useDashboardData();
  // Most attendees first, so the page opens on an event that has some.
  const attendeeEventSlugs = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of attendees) counts.set(a.eventSlug, (counts.get(a.eventSlug) ?? 0) + 1);
    return events.map((e) => e.slug).sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0));
  }, [events, attendees]);
  const [slug, setSlug] = useState(attendeeEventSlugs[0] ?? "");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  // Check-ins made on this page, shown at once while they save.
  const [overrides, setOverrides] = useState<Record<string, string | null>>({});

  const event = events.find((e) => e.slug === slug) ?? events[0];
  const all = useMemo(
    () => attendees.filter((a) => a.eventSlug === slug).map((a) => ({ ...a, checkedInAt: a.id in overrides ? overrides[a.id] : a.checkedInAt })),
    [attendees, slug, overrides],
  );

  const total = all.length;
  const checkedIn = all.filter((a) => a.checkedInAt).length;
  const notChecked = total - checkedIn;
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);

  const typeOptions = useMemo(
    () => [{ value: "all", label: "All Tickets" }, ...[...new Set(all.map((a) => a.ticketType))].sort().map((t) => ({ value: t, label: t }))],
    [all],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter((a) => {
      if (q && !(a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q) || a.orderId.toLowerCase().includes(q) || a.id.toLowerCase().includes(q))) return false;
      if (type !== "all" && a.ticketType !== type) return false;
      if (status === "in" && !a.checkedInAt) return false;
      if (status === "out" && a.checkedInAt) return false;
      return true;
    });
  }, [all, query, type, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);

  const allOnPage = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const someOnPage = rows.some((r) => selected.has(r.id));
  const selectAll = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (selectAll.current) selectAll.current.indeterminate = someOnPage && !allOnPage;
  }, [someOnPage, allOnPage]);

  // Filters and pages start the selection over, so "selected" always means "visible and ticked".
  function change<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setPage(1);
      setSelected(new Set());
    };
  }

  const router = useRouter();
  const [, startRefresh] = useTransition();
  const [saveError, setSaveError] = useState("");

  function setCheckIn(ids: string[], value: boolean) {
    const when = value ? lagosNow() : null;
    const before = Object.fromEntries(ids.map((id) => [id, (all.find((a) => a.id === id)?.checkedInAt ?? null) as string | null]));
    setOverrides((prev) => ({ ...prev, ...Object.fromEntries(ids.map((id) => [id, when])) }));
    setSaveError("");
    const job = value ? checkInTickets({ slug, ids }) : undoCheckIn({ slug, ids });
    void job.then((r) => {
      if (!r.ok) {
        setSaveError(r.error);
        setOverrides((prev) => ({ ...prev, ...Object.fromEntries(ids.map((id) => [id, before[id]])) }));
      }
      startRefresh(() => router.refresh());
    });
  }

  function exportCsv() {
    downloadCsv(
      `convena-attendees-${slug}.csv`,
      ["Attendee", "Email", "Event", "Ticket type", "Order ID", "Status", "Check-in time"],
      filtered.map((a: Attendee) => [
        a.name,
        a.email,
        event.title,
        a.ticketType,
        a.orderId,
        a.checkedInAt ? "Checked In" : "Not Checked In",
        a.checkedInAt ? `${formatShortDate(a.checkedInAt)} ${formatClock(a.checkedInAt)}` : "",
      ]),
    );
  }

  const cards = [
    { label: "Total Attendees", value: total, Icon: Users, card: "bg-[#F1EAFE]", icon: "text-[#6D28F2]" },
    { label: "Checked In", value: checkedIn, Icon: UserCheck, card: "bg-[#FFEFE6]", icon: "text-[#C2410C]", badge: `${pct(checkedIn)}%`, badgeClass: "bg-[#D3F2E2] text-[#0B7A3B]" },
    { label: "Not Checked In", value: notChecked, Icon: UserX, card: "bg-[#EDE9F7]", icon: "text-[#4A4862]", badge: `${pct(notChecked)}%`, badgeClass: "bg-[#DDD8EC] text-[#4A4862]" },
    { label: "Total Tickets", value: total, Icon: Ticket, card: "bg-[#F1EAFE]", icon: "text-[#6D28F2]" },
  ];

  if (!event) {
    return (
      <div className="mx-auto max-w-[96rem]">
        <EmptyState
          Icon={Users}
          title="No attendees yet"
          text="Once you publish an event and people get tickets, they appear here and you can check them in."
          href="/dashboard/events/new"
          cta="Create an event"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[96rem] space-y-6">
      <section aria-label={`Attendee summary for ${event.title}`} className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:max-[1399px]:grid-cols-2 min-[1400px]:grid-cols-4">
        {cards.map(({ label, value, Icon, card, icon, badge, badgeClass }) => (
          <article key={label} className={`flex items-center gap-4 rounded-2xl p-5 ${card}`}>
            <Icon aria-hidden className={`size-9 shrink-0 ${icon}`} strokeWidth={1.75} />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[#14122B]">{label}</h2>
              <p className="mt-1 flex items-center gap-3 whitespace-nowrap text-3xl font-extrabold tracking-tight text-[#14122B]">
                {value.toLocaleString("en-US")}
                {badge && <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${badgeClass}`}>{badge}</span>}
              </p>
            </div>
          </article>
        ))}
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <EventSelect
          slugs={attendeeEventSlugs}
          value={slug}
          onChange={(next) => {
            setSlug(next);
            setType("all");
            setStatus("all");
            setQuery("");
            setPage(1);
            setSelected(new Set());
          }}
        />
        <div>
          <p id="attendance-label" className="mb-1.5 text-sm font-bold text-[#14122B]">
            Event Attendance
          </p>
          <div className="flex min-h-[4.25rem] flex-col justify-center rounded-xl border border-[#E4DAF6] bg-white px-4 py-3">
            <div
              role="progressbar"
              aria-labelledby="attendance-label"
              aria-valuenow={pct(checkedIn)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2.5 overflow-hidden rounded-full bg-[#EFE8FA]"
            >
              <div className="h-full rounded-full bg-gradient-to-r from-[#6D28F2] to-[#8B2BE0]" style={{ width: `${pct(checkedIn)}%` }} />
            </div>
            <p className="mt-2 text-sm text-[#14122B]">
              {checkedIn.toLocaleString("en-US")} / {total.toLocaleString("en-US")} Checked In ({pct(checkedIn)}%)
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_repeat(2,12rem)_auto_auto]">
        <form role="search" onSubmit={(e) => e.preventDefault()} className="sm:col-span-2 lg:col-span-1">
          <label htmlFor="attendees-search" className="sr-only">
            Search attendees
          </label>
          <div className={selectWrap}>
            <Search className="size-4 shrink-0 text-[#5B5B70]" aria-hidden />
            <input
              id="attendees-search"
              type="search"
              value={query}
              onChange={(e) => change(setQuery)(e.target.value)}
              placeholder="Search attendees…"
              className="w-0 min-w-0 flex-1 bg-transparent outline-none placeholder:text-[#8A86A0]"
            />
          </div>
        </form>
        <SelectFilter idPrefix="attendees" label="Ticket" Icon={Tag} value={type} onChange={change(setType)} options={typeOptions} />
        <SelectFilter
          idPrefix="attendees"
          label="Status"
          Icon={CheckCircle2}
          value={status}
          onChange={change(setStatus)}
          options={[
            { value: "all", label: "All Status" },
            { value: "in", label: "Checked In" },
            { value: "out", label: "Not Checked In" },
          ]}
        />
        <button
          type="button"
          onClick={exportCsv}
          disabled={filtered.length === 0}
          className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#E4DAF6] bg-white px-5 text-sm font-semibold text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download className="size-4" aria-hidden /> Export
        </button>
        <Link
          href={`/dashboard/tickets/event/${slug}/check-in`}
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6D28F2] to-[#8B2BE0] px-5 text-sm font-bold text-white outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2"
        >
          <ScanLine className="size-5" aria-hidden /> Check In Attendee
        </Link>
      </div>

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#F1EAFE] px-4 py-2.5 text-sm" role="region" aria-label="Bulk actions">
          <p className="font-bold text-[#5B1FD1]" aria-live="polite">
            {selected.size} selected
          </p>
          <button
            type="button"
            onClick={() => {
              // Anyone already checked in keeps their original arrival time.
              setCheckIn([...selected].filter((id) => !all.find((a) => a.id === id)?.checkedInAt), true);
              setSelected(new Set());
            }}
            className="rounded-lg bg-[#6A12B8] px-3.5 py-1.5 font-semibold text-white outline-none hover:bg-[#5B0FA0] focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2"
          >
            Check in selected
          </button>
          <button
            type="button"
            onClick={() => setSelected(new Set())}
            className="rounded-lg px-3 py-1.5 font-semibold text-[#5B1FD1] outline-none hover:bg-white/60 focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
          >
            Clear
          </button>
        </div>
      )}

      {saveError && (
        <p role="alert" className="rounded-xl bg-[#FFE3E1] px-4 py-3 text-sm font-semibold text-[#B42318]">
          {saveError}
        </p>
      )}

      <section aria-label="Attendees" className="rounded-2xl border border-[#E4DAF6] bg-white">
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[52rem] text-left text-sm">
            <caption className="sr-only">Attendees for {event.title}</caption>
            <thead>
              <tr className="bg-[#F6F1FD] text-xs font-bold text-[#14122B]">
                <th scope="col" className="w-12 rounded-tl-2xl py-3.5 pl-4">
                  <input
                    ref={selectAll}
                    type="checkbox"
                    aria-label="Select all attendees on this page"
                    checked={allOnPage}
                    disabled={rows.length === 0}
                    onChange={() => setSelected(allOnPage ? new Set() : new Set(rows.map((r) => r.id)))}
                    className="size-4 cursor-pointer accent-[#6D28F2]"
                  />
                </th>
                <th scope="col" className="px-3 py-3.5">Attendee</th>
                <th scope="col" className="px-3 py-3.5">Ticket Type</th>
                <th scope="col" className="px-3 py-3.5">Order ID</th>
                <th scope="col" className="px-3 py-3.5">Status</th>
                <th scope="col" className="px-3 py-3.5">Check-in Time</th>
                <th scope="col" className="rounded-tr-2xl px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE8FA]">
              {rows.map((a) => (
                <tr key={a.id} className={cn(selected.has(a.id) && "bg-[#FBF8FF]")}>
                  <td className="py-4 pl-4">
                    <input
                      type="checkbox"
                      aria-label={`Select ${a.name}`}
                      checked={selected.has(a.id)}
                      onChange={() =>
                        setSelected((prev) => {
                          const next = new Set(prev);
                          if (next.has(a.id)) next.delete(a.id);
                          else next.add(a.id);
                          return next;
                        })
                      }
                      className="size-4 cursor-pointer accent-[#6D28F2]"
                    />
                  </td>
                  <th scope="row" className="px-3 py-4 font-normal">
                    <div className="flex items-center gap-3">
                      <Avatar name={a.name} />
                      <div className="min-w-0">
                        <p className="whitespace-nowrap font-bold text-[#14122B]">{a.name}</p>
                        <p className="text-xs text-[#5B5B70]">{a.email}</p>
                      </div>
                    </div>
                  </th>
                  <td className="whitespace-nowrap px-3 py-4 text-[#14122B]">{a.ticketType}</td>
                  <td className="px-3 py-4">
                    <span className="whitespace-nowrap rounded-lg bg-[#F1EAFE] px-2.5 py-1.5 text-xs font-bold text-[#5B1FD1]">{a.orderId}</span>
                  </td>
                  <td className="px-3 py-4">
                    {a.checkedInAt ? (
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#D3F2E2] px-3 py-1 text-xs font-bold text-[#0B7A3B]">
                        <CheckCircle2 className="size-4" aria-hidden /> Checked In
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#ECEBF2] px-3 py-1 text-xs font-bold text-[#4A4862]">
                        <Clock className="size-4" aria-hidden /> Not Checked In
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-[#4A4862]">
                    {a.checkedInAt ? (
                      <>
                        <p>{formatShortDate(a.checkedInAt)}</p>
                        <p>{formatClock(a.checkedInAt)}</p>
                      </>
                    ) : (
                      <>
                        <span aria-hidden>&mdash;</span>
                        <span className="sr-only">Not checked in yet</span>
                      </>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        href={`/dashboard/attendees/${a.id}`}
                        aria-label={`View ${a.name}`}
                        className="grid size-9 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                      >
                        <Eye className="size-[18px]" aria-hidden />
                      </Link>
                      <PopoverMenu
                        label={`More actions for ${a.name}`}
                        triggerClassName="grid size-9 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                        trigger={<MoreVertical className="size-[18px]" aria-hidden />}
                      >
                        <button type="button" onClick={() => setCheckIn([a.id], !a.checkedInAt)} className={menuItemClass}>
                          {a.checkedInAt ? <Undo2 className="size-4" aria-hidden /> : <UserCheck className="size-4" aria-hidden />}
                          {a.checkedInAt ? "Undo check-in" : "Check in"}
                        </button>
                        <a href={`mailto:${a.email}`} className={menuItemClass}>
                          <Mail className="size-4" aria-hidden /> Email attendee
                        </a>
                      </PopoverMenu>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {rows.length === 0 && (
          <div className="px-5 py-14 text-center">
            <p className="font-bold text-[#14122B]">No attendees match your filters</p>
            <p className="mt-1 text-sm text-[#5B5B70]">Try a different search, ticket type or status.</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setType("all");
                setStatus("all");
                setPage(1);
              }}
              className="mt-4 rounded-xl border border-[#E4DAF6] px-4 py-2 text-sm font-semibold text-[#6D28F2] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
            >
              Clear filters
            </button>
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#5B5B70]" aria-live="polite">
          {filtered.length === 0
            ? "Showing 0 attendees"
            : `Showing ${start + 1}–${start + rows.length} of ${filtered.length.toLocaleString("en-US")} attendee${filtered.length === 1 ? "" : "s"}`}
        </p>
        <Pagination
          page={current}
          pages={pages}
          onChange={(n) => {
            setPage(n);
            setSelected(new Set());
          }}
        />
      </div>
    </div>
  );
}
