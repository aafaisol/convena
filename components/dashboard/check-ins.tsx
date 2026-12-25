"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronRight, Clock, Download, Mail, MoreVertical, QrCode, ScanLine, Search, UserCheck, UserRound, Users, Camera, Undo2, UsersRound, X, type LucideIcon } from "lucide-react";

import { checkInTicket, checkInTickets, undoCheckIn } from "@/app/actions/checkin";
import { downloadCsv } from "@/lib/csv";
import type { CheckInAttendee } from "@/lib/checkin-data";
import { formatClock } from "@/lib/dashboard-data";
import { dayShort } from "@/lib/sales-data";
import { lagosNow } from "@/lib/time";
import { cn } from "@/lib/utils";

import { useDashboardData } from "./dashboard-data";

import { Avatar } from "./avatar";
import { DoorStaffDialog } from "./door-staff-dialog";
import { EventSelect } from "./event-select";
import { Pagination } from "./pagination";
import { menuItemClass, PopoverMenu } from "./popover-menu";
import { ScannerDialog, type ScanMethod, type ScanResult } from "./scanner-dialog";
import { selectWrap } from "./select-filter";

const PAGE_SIZE = 8;
/** Check-ins made on this screen, by "<slug>:<attendee id>". Lifted into the page so they survive switching tabs. */
export type CheckInOverrides = Record<string, string | null>;

const when = (iso: string) => `${dayShort(iso.slice(0, 10))}, ${formatClock(iso)}`;
const pct = (n: number, total: number) => (total ? Math.round((n / total) * 1000) / 10 : 0);

function Stat({ label, Icon, tone, children }: { label: string; Icon: LucideIcon; tone: string; children: React.ReactNode }) {
  return (
    <article className="flex items-center gap-3 rounded-2xl border border-[#E4DAF6] bg-white p-4 sm:gap-4 sm:p-5">
      <span aria-hidden className={cn("grid size-12 shrink-0 place-items-center rounded-2xl sm:size-14", tone)}>
        <Icon className="size-6 sm:size-7" strokeWidth={1.75} />
      </span>
      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-[#14122B]">{label}</h3>
        {children}
      </div>
    </article>
  );
}

export function CheckIns({ slug, onSlugChange, overrides, setOverrides }: { slug: string; onSlugChange: (slug: string) => void; overrides: CheckInOverrides; setOverrides: (fn: (o: CheckInOverrides) => CheckInOverrides) => void }) {
  const router = useRouter();
  const [, startRefresh] = useTransition();
  const [saveError, setSaveError] = useState("");
  const { ticketEvents, allEvents, attendeesBySlug } = useDashboardData();
  const event = allEvents.find((e) => e.slug === slug)!;
  const entry = ticketEvents.find((t) => t.slug === slug)!;
  const base = useMemo(() => attendeesBySlug[slug] ?? [], [attendeesBySlug, slug]);
  const all = useMemo<CheckInAttendee[]>(() => base.map((a) => (`${slug}:${a.id}` in overrides ? { ...a, checkedInAt: overrides[`${slug}:${a.id}`] } : a)), [base, overrides, slug]);

  const total = all.length;
  const done = all.filter((a) => a.checkedInAt).length;

  const [query, setQuery] = useState("");
  const [ticket, setTicket] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [scanner, setScanner] = useState(false);
  const [doorStaff, setDoorStaff] = useState(false);
  const [note, setNote] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const logTop = useRef<HTMLElement>(null);

  useEffect(() => {
    setQuery("");
    setTicket("all");
    setStatus("all");
    setPage(1);
    setPicked(new Set());
    setNote("");
  }, [slug]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter((a) => {
      if (q && !(a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q) || a.code.toLowerCase().includes(q))) return false;
      if (ticket !== "all" && a.ticketType !== ticket) return false;
      if (status === "in" && !a.checkedInAt) return false;
      if (status === "out" && a.checkedInAt) return false;
      return true;
    });
  }, [all, query, ticket, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);

  function filtering<T>(setter: (v: T) => void) {
    return (v: T) => {
      setter(v);
      setPage(1);
      setPicked(new Set());
    };
  }

  const refresh = () => startRefresh(() => router.refresh());

  // The attendee list is read from the database, so a scan on another phone shows up here too.
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, 20000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Shows the change at once, saves it, and puts the old value back if saving fails. */
  function mark(ids: string[], on: boolean) {
    const at = on ? lagosNow() : null;
    const before = Object.fromEntries(ids.map((id) => [id, (all.find((a) => a.id === id)?.checkedInAt ?? null) as string | null]));
    setOverrides((o) => ({ ...o, ...Object.fromEntries(ids.map((id) => [`${slug}:${id}`, at])) }));
    setSaveError("");
    const job = on ? checkInTickets({ slug, ids }) : undoCheckIn({ slug, ids });
    void job.then((r) => {
      if (!r.ok) {
        setSaveError(r.error);
        setOverrides((o) => ({ ...o, ...Object.fromEntries(ids.map((id) => [`${slug}:${id}`, before[id]])) }));
      }
      refresh();
    });
  }

  function checkInOne(a: CheckInAttendee, on: boolean) {
    mark([a.id], on);
    setNote(on ? `${a.name} checked in.` : `Check-in undone for ${a.name}.`);
  }

  async function scan(code: string, method: ScanMethod): Promise<ScanResult> {
    const r = await checkInTicket({ slug, code, method });
    if (!r.ok) return { tone: "error", title: "Couldn't check", text: r.error };
    const who = [r.name, r.ticketType].filter(Boolean).join(" · ");
    if (r.outcome === "success") {
      if (r.ticketId) setOverrides((o) => ({ ...o, [`${slug}:${r.ticketId}`]: lagosNow() }));
      refresh();
      return { tone: "ok", title: "Checked in", text: who || "Ticket accepted." };
    }
    refresh();
    if (r.outcome === "duplicate") {
      const t = r.checkedInAt ? new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" }).format(new Date(r.checkedInAt)) : "earlier";
      return { tone: "warn", title: "Already checked in", text: `${who || "This ticket"} was scanned at ${t}.` };
    }
    if (r.outcome === "wrong_event") return { tone: "error", title: "Wrong event", text: `This ticket is for a different event, not ${event.title}.` };
    if (r.outcome === "cancelled") return { tone: "error", title: "Ticket cancelled", text: `${who || "This ticket"} was cancelled or refunded.` };
    return { tone: "error", title: "Ticket not found", text: `No ticket matches "${code}".` };
  }

  const pageIds = rows.map((a) => a.id);
  const pickedOnPage = pageIds.filter((id) => picked.has(id)).length;
  const allBox = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (allBox.current) allBox.current.indeterminate = pickedOnPage > 0 && pickedOnPage < pageIds.length;
  });
  function toggle(id: string, on: boolean) {
    setPicked((p) => {
      const n = new Set(p);
      if (on) n.add(id);
      else n.delete(id);
      return n;
    });
  }
  function togglePage(on: boolean) {
    setPicked((p) => {
      const n = new Set(p);
      for (const id of pageIds) {
        if (on) n.add(id);
        else n.delete(id);
      }
      return n;
    });
  }
  const chosen = filtered.filter((a) => picked.has(a.id));
  const chosenPending = chosen.filter((a) => !a.checkedInAt);

  function downloadList() {
    downloadCsv(
      "convena-checkin-list.csv",
      ["Ticket code", "Name", "Email", "Ticket type", "Status", "Checked in at"],
      all.map((a) => [a.code, a.name, a.email, a.ticketType, a.checkedInAt ? "Checked in" : "Not checked in", a.checkedInAt ? when(a.checkedInAt) : ""]),
    );
  }

  const typeOptions = [{ value: "all", label: "All Tickets" }, ...entry.types.map((t) => ({ value: t.name, label: t.name }))];
  const selectCls = "h-11 w-full cursor-pointer appearance-none rounded-xl border border-[#E4DAF6] bg-white pl-3.5 pr-9 text-sm font-medium text-[#14122B] outline-none focus:border-[#6D28F2] focus:ring-2 focus:ring-[#6D28F2]/25";
  const donePct = pct(done, total);

  return (
    <>
      <div className="max-w-xl">
        <EventSelect slugs={ticketEvents.map((t) => t.slug)} value={slug} onChange={onSlugChange} />
      </div>

      <section aria-label={`Check-in summary for ${event.title}`} className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:max-[1399px]:grid-cols-2 min-[1400px]:grid-cols-4">
        <Stat label="Total Attendees" Icon={Users} tone="bg-[#F1EAFE] text-[#6D28F2]">
          <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#14122B] 2xl:text-3xl">{total.toLocaleString("en-US")}</p>
        </Stat>
        <Stat label="Checked In" Icon={Check} tone="bg-[#E4F7EE] text-[#12A150]">
          <p className="mt-1 flex items-center gap-3 text-2xl font-extrabold tracking-tight text-[#14122B] 2xl:text-3xl">
            {done.toLocaleString("en-US")} <span className="rounded-full bg-[#D3F2E2] px-2.5 py-0.5 text-xs font-bold text-[#0B7A3B]">{donePct}%</span>
          </p>
        </Stat>
        <Stat label="Not Checked In" Icon={UserRound} tone="bg-[#F1EAFE] text-[#6D28F2]">
          <p className="mt-1 flex items-center gap-3 text-2xl font-extrabold tracking-tight text-[#14122B] 2xl:text-3xl">
            {(total - done).toLocaleString("en-US")} <span className="rounded-full bg-[#F1EAFE] px-2.5 py-0.5 text-xs font-bold text-[#5B1FD1]">{total ? Math.round((100 - donePct) * 10) / 10 : 0}%</span>
          </p>
        </Stat>
        <Stat label="Check-in Method" Icon={QrCode} tone="bg-[#F1EAFE] text-[#6D28F2]">
          <p className="mt-1 whitespace-nowrap text-xl font-extrabold tracking-tight text-[#14122B] min-[1400px]:text-lg 2xl:text-2xl">QR Code / Manual</p>
        </Stat>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 min-[1400px]:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0 space-y-6">
          <section aria-labelledby="cp-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="cp-title" className="text-xl font-extrabold text-[#14122B]">
                Check-in Progress
              </h2>
              <p className="font-semibold text-[#14122B]">
                {done.toLocaleString("en-US")} / {total.toLocaleString("en-US")} ({donePct}%)
              </p>
            </div>
            <div role="progressbar" aria-labelledby="cp-title" aria-valuenow={Math.round(donePct)} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`${done} of ${total} checked in`} className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#EFE8FA]">
              <div className="h-full rounded-full bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] transition-[width]" style={{ width: `${donePct}%` }} />
            </div>
          </section>

          <section ref={logTop} aria-labelledby="cl-title" className="scroll-mt-24 rounded-2xl border border-[#E4DAF6] bg-white p-5 sm:p-6">
            <h2 id="cl-title" className="text-xl font-extrabold text-[#14122B]">
              Check-in Log
            </h2>
            <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-[minmax(0,1fr)_9.5rem_9.5rem]">
              <form role="search" onSubmit={(e) => e.preventDefault()} className="sm:col-auto">
                <label htmlFor="ci-search" className="sr-only">
                  Search by name, email or ticket ID
                </label>
                <div className={selectWrap}>
                  <Search className="size-4 shrink-0 text-[#5B5B70]" aria-hidden />
                  <input ref={search} id="ci-search" type="search" value={query} onChange={(e) => filtering(setQuery)(e.target.value)} placeholder="Search by name, email or ticket ID…" className="w-0 min-w-0 flex-1 bg-transparent outline-none placeholder:text-[#8A86A0]" />
                </div>
              </form>
              <div className="relative">
                <label htmlFor="ci-ticket" className="sr-only">
                  Ticket type
                </label>
                <select id="ci-ticket" value={ticket} onChange={(e) => filtering(setTicket)(e.target.value)} className={selectCls}>
                  {typeOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <Chevron />
              </div>
              <div className="relative">
                <label htmlFor="ci-status" className="sr-only">
                  Status
                </label>
                <select id="ci-status" value={status} onChange={(e) => filtering(setStatus)(e.target.value)} className={selectCls}>
                  <option value="all">All Status</option>
                  <option value="in">Checked In</option>
                  <option value="out">Not Checked In</option>
                </select>
                <Chevron />
              </div>
            </div>

            {chosen.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-[#F1EAFE] px-3.5 py-2 text-sm font-semibold text-[#14122B]">
                <span aria-live="polite">{chosen.length} selected</span>
                <button
                  type="button"
                  disabled={chosenPending.length === 0}
                  onClick={() => {
                    mark(chosenPending.map((a) => a.id), true);
                    setNote(`${chosenPending.length} attendee${chosenPending.length === 1 ? "" : "s"} checked in.`);
                    setPicked(new Set());
                  }}
                  className="ml-auto flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[#5B1FD1] outline-none hover:bg-[#FBF8FF] focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <UserCheck className="size-4" aria-hidden /> Check in{chosenPending.length ? ` (${chosenPending.length})` : ""}
                </button>
                <button type="button" onClick={() => setPicked(new Set())} className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-[#5B1FD1] outline-none hover:bg-white focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
                  <X className="size-4" aria-hidden /> Clear
                </button>
              </div>
            )}
            <p className="sr-only" role="status" aria-live="polite">
              {note}
            </p>
            {saveError && (
              <p role="alert" className="mt-3 rounded-xl bg-[#FFE3E1] px-3.5 py-2.5 text-sm font-semibold text-[#B42318]">
                {saveError}
              </p>
            )}

            <div className="relative -mx-5 mt-4 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
              <table className="w-full min-w-[40rem] text-left text-sm">
                <caption className="sr-only">Attendees of {event.title} and their check-in status</caption>
                <thead>
                  <tr className="bg-[#F6F1FD] text-xs font-bold text-[#14122B]">
                    <th scope="col" className="w-10 rounded-l-xl py-3 pl-4">
                      <input ref={allBox} type="checkbox" aria-label="Select all attendees on this page" checked={rows.length > 0 && pickedOnPage === rows.length} disabled={rows.length === 0} onChange={(e) => togglePage(e.target.checked)} className="size-[18px] accent-[#6D28F2]" />
                    </th>
                    <th scope="col" className="px-3 py-3">Attendee</th>
                    <th scope="col" className="px-3 py-3">Ticket Type</th>
                    <th scope="col" className="px-3 py-3">Check-in Time</th>
                    <th scope="col" className="px-3 py-3">Status</th>
                    <th scope="col" className="rounded-r-xl px-3 py-3 text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8FA]">
                  {rows.map((a) => (
                    <tr key={a.id} className={picked.has(a.id) ? "bg-[#FBF8FF]" : undefined}>
                      <td className="py-3 pl-4">
                        <input type="checkbox" aria-label={`Select ${a.name}`} checked={picked.has(a.id)} onChange={(e) => toggle(a.id, e.target.checked)} className="size-[18px] accent-[#6D28F2]" />
                      </td>
                      <th scope="row" className="px-3 py-3 font-normal">
                        <div className="flex items-center gap-3">
                          <Avatar name={a.name} />
                          <div className="min-w-0">
                            <p className="whitespace-nowrap font-bold text-[#14122B]">{a.name}</p>
                            <p className="text-xs text-[#5B5B70]">{a.email}</p>
                          </div>
                        </div>
                      </th>
                      <td className="px-3 py-3">
                        <span className="inline-block whitespace-nowrap rounded-full bg-[#F1EAFE] px-3 py-1 text-xs font-bold text-[#5B1FD1]">{a.ticketType}</span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-[#14122B]">{a.checkedInAt ? when(a.checkedInAt) : <span aria-label="Not checked in yet">&mdash;</span>}</td>
                      <td className="px-3 py-3">
                        {a.checkedInAt ? (
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#D3F2E2] px-3 py-1 text-xs font-bold text-[#0B7A3B]">
                            <Check className="size-3.5" aria-hidden /> Checked In
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#FFF1D6] px-3 py-1 text-xs font-bold text-[#9A5B00]">
                            <Clock className="size-3.5" aria-hidden /> Not Checked In
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex justify-end">
                          <PopoverMenu
                            label={`More actions for ${a.name}`}
                            triggerClassName="grid size-9 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                            trigger={<MoreVertical className="size-[18px]" aria-hidden />}
                          >
                            {a.checkedInAt ? (
                              <button type="button" onClick={() => checkInOne(a, false)} className={menuItemClass}>
                                <Undo2 className="size-4" aria-hidden /> Undo check-in
                              </button>
                            ) : (
                              <button type="button" onClick={() => checkInOne(a, true)} className={menuItemClass}>
                                <UserCheck className="size-4" aria-hidden /> Check in
                              </button>
                            )}
                            <a href={`mailto:${a.email}?subject=${encodeURIComponent(`Your ticket for ${event.title}`)}`} className={menuItemClass}>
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
              <div className="px-5 py-12 text-center">
                <p className="font-bold text-[#14122B]">{total === 0 ? "No attendees yet" : "No attendees match your filters"}</p>
                <p className="mt-1 text-sm text-[#5B5B70]">{total === 0 ? "Attendees appear here once tickets are sold." : "Try a different search, ticket type or status."}</p>
                {total > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setTicket("all");
                      setStatus("all");
                      setPage(1);
                    }}
                    className="mt-4 rounded-xl border border-[#E4DAF6] px-4 py-2 text-sm font-semibold text-[#6D28F2] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[#5B5B70]" aria-live="polite">
                {filtered.length === 0 ? "Showing 0 attendees" : `Showing ${start + 1}\u2013${start + rows.length} of ${filtered.length.toLocaleString("en-US")} attendee${filtered.length === 1 ? "" : "s"}`}
              </p>
              <Pagination page={current} pages={pages} onChange={setPage} />
            </div>
          </section>
        </div>

        <aside className="min-w-0 space-y-6">
          <section aria-labelledby="scan-card-title" className="rounded-2xl bg-gradient-to-br from-[#3E0A78] to-[#6A12B8] p-6 text-center text-white">
            <span aria-hidden className="mx-auto grid size-24 place-items-center rounded-2xl border-2 border-white/60">
              <QrCode className="size-12" strokeWidth={1.5} />
            </span>
            <h2 id="scan-card-title" className="mt-5 text-xl font-extrabold">
              Scan Attendee Ticket
            </h2>
            <p className="mt-1.5 text-sm text-white/80">Scan the QR code on the attendee&rsquo;s ticket, or enter the ticket code.</p>
            <button
              type="button"
              onClick={() => setScanner(true)}
              className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white text-sm font-bold text-[#3E0A78] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#3E0A78]"
            >
              <Camera className="size-4" aria-hidden /> Open Scanner
            </button>
          </section>

          <section aria-labelledby="opts-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-5">
            <h2 id="opts-title" className="text-xl font-extrabold text-[#14122B]">
              Check-in Options
            </h2>
            <ul className="mt-3 divide-y divide-[#EFE8FA]">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    logTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                    search.current?.focus({ preventScroll: true });
                  }}
                  className="flex w-full items-center gap-3 rounded-xl py-3 text-left outline-none hover:bg-[#FBF8FF] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                >
                  <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
                    <UserCheck className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-[#14122B]">Manual Check-in</span>
                    <span className="block text-sm text-[#5B5B70]">Search and check in an attendee</span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-[#14122B]" aria-hidden />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setDoorStaff(true)}
                  className="flex w-full items-center gap-3 rounded-xl py-3 text-left outline-none hover:bg-[#FBF8FF] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                >
                  <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
                    <UsersRound className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-[#14122B]">Door Staff Access</span>
                    <span className="block text-sm text-[#5B5B70]">Share a scanner link and PIN with helpers</span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-[#14122B]" aria-hidden />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  disabled={total === 0}
                  onClick={downloadList}
                  className="flex w-full items-center gap-3 rounded-xl py-3 text-left outline-none hover:bg-[#FBF8FF] focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
                    <Download className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-[#14122B]">Download Check-in List</span>
                    <span className="block text-sm text-[#5B5B70]">Get the full attendee list for offline use</span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-[#14122B]" aria-hidden />
                </button>
              </li>
            </ul>
          </section>
        </aside>
      </div>

      <ScannerDialog open={scanner} onClose={() => setScanner(false)} onScan={scan} />
      <DoorStaffDialog open={doorStaff} onClose={() => setDoorStaff(false)} slug={slug} eventTitle={event.title} />
    </>
  );
}

function Chevron() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#5B5B70]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
