"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Camera, CameraOff, Check, CheckCircle2, Flashlight, Loader2, Play, QrCode, Square, TicketCheck, TriangleAlert, Users, XCircle, type LucideIcon } from "lucide-react";

import { checkInTicket } from "@/app/actions/checkin";
import { formatClock } from "@/lib/dashboard-data";
import { lagosNow } from "@/lib/time";
import { cn } from "@/lib/utils";

import { Avatar } from "./avatar";
import { useDashboardData } from "./dashboard-data";
import { EventSelect } from "./event-select";
import { beep, type ScanResult } from "./scanner-dialog";
import { useQrScanner } from "./use-qr-scanner";

const STATUS = {
  Ongoing: { label: "Event Live", pill: "bg-[#DDF5E8] text-[#0B7A3B]", dot: "bg-[#12A150]" },
  Upcoming: { label: "Not started yet", pill: "bg-[#F1EAFE] text-[#5B1FD1]", dot: "bg-[#6D28F2]" },
  Completed: { label: "Event ended", pill: "bg-[#EFE8FA] text-[#5B5B70]", dot: "bg-[#8A86A0]" },
  Cancelled: { label: "Cancelled", pill: "bg-[#FFE3E1] text-[#B42318]", dot: "bg-[#B42318]" },
} as const;

const tones = {
  ok: { box: "bg-[#E4F7EE] text-[#0B7A3B]", Icon: CheckCircle2, title: "Checked in" },
  warn: { box: "bg-[#FFF1D6] text-[#9A5B00]", Icon: TriangleAlert, title: "Ticket Used" },
  error: { box: "bg-[#FFE3E1] text-[#B42318]", Icon: XCircle, title: "Not valid" },
} as const;

function Tile({ label, value, Icon }: { label: string; value: number; Icon: LucideIcon }) {
  return (
    <article className="flex min-w-0 flex-col items-center rounded-2xl border border-[#E4DAF6] bg-white px-2 py-4 text-center">
      <span aria-hidden className="grid size-11 place-items-center rounded-full bg-[#F1EAFE] text-[#6A12B8]">
        <Icon className="size-5" strokeWidth={1.75} />
      </span>
      <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#14122B] sm:text-3xl">{value.toLocaleString("en-US")}</p>
      <h3 className="text-xs font-medium text-[#14122B] sm:text-sm">{label}</h3>
    </article>
  );
}

/** A phone showing a QR code, drawn here so no stock image is needed. */
function PhoneArt() {
  return (
    <svg aria-hidden viewBox="0 0 160 190" className="h-36 w-auto shrink-0 sm:h-44">
      <rect x="38" y="6" width="96" height="176" rx="18" fill="#2A0F5C" />
      <rect x="45" y="14" width="82" height="160" rx="12" fill="#EFE5FF" />
      <rect x="70" y="9" width="32" height="5" rx="2.5" fill="#14122B" />
      {[0, 1, 2].map((i) => (
        <g key={i} fill="none" stroke="#6A12B8" strokeWidth="4" strokeLinecap="round">
          <path d={["M58 48v-10a6 6 0 0 1 6-6h10", "M114 48v-10a6 6 0 0 0-6-6h-10", "M58 118v10a6 6 0 0 0 6 6h10"][i]} />
        </g>
      ))}
      <path d="M114 118v10a6 6 0 0 1-6 6h-10" fill="none" stroke="#6A12B8" strokeWidth="4" strokeLinecap="round" />
      <g fill="#4B0F93">
        <rect x="68" y="50" width="14" height="14" rx="2" />
        <rect x="90" y="50" width="14" height="14" rx="2" />
        <rect x="68" y="72" width="14" height="14" rx="2" />
        <rect x="90" y="72" width="6" height="6" />
        <rect x="100" y="76" width="6" height="6" />
        <rect x="92" y="86" width="6" height="6" />
        <rect x="102" y="90" width="6" height="6" />
        <rect x="72" y="92" width="6" height="6" />
        <rect x="84" y="98" width="6" height="6" />
      </g>
      <g fill="#EFE5FF">
        <rect x="71" y="53" width="8" height="8" />
        <rect x="93" y="53" width="8" height="8" />
        <rect x="71" y="75" width="8" height="8" />
      </g>
      <path d="M8 40l10 6M10 62l12-1" stroke="#6A12B8" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function CheckInStation({ slug: initialSlug }: { slug: string }) {
  const router = useRouter();
  const [, startRefresh] = useTransition();
  const { ticketEvents, allEvents, attendeesBySlug } = useDashboardData();
  const slug = initialSlug;
  const event = allEvents.find((e) => e.slug === slug);

  // Scans made on this screen show at once; the database copy catches up on the next refresh.
  const [local, setLocal] = useState<Record<string, string>>({});
  const base = useMemo(() => attendeesBySlug[slug] ?? [], [attendeesBySlug, slug]);
  const all = useMemo(() => base.map((a) => (local[a.id] ? { ...a, checkedInAt: a.checkedInAt ?? local[a.id] } : a)), [base, local]);
  const total = all.length;
  const done = all.filter((a) => a.checkedInAt).length;
  const recent = useMemo(() => all.filter((a) => a.checkedInAt).sort((a, b) => (b.checkedInAt! > a.checkedInAt! ? 1 : -1)).slice(0, 5), [all]);

  const [active, setActive] = useState(true);
  const [code, setCode] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [checking, setChecking] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const open = !!event && event.status !== "Cancelled" && event.status !== "Draft";

  const refresh = useCallback(() => startRefresh(() => router.refresh()), [router]);
  useEffect(() => {
    const id = window.setInterval(() => document.visibilityState === "visible" && refresh(), 20000);
    return () => window.clearInterval(id);
  }, [refresh]);

  const handle = useCallback(
    async (value: string, method: "qr" | "manual") => {
      scanner.busy.current = true;
      setChecking(true);
      let r: ScanResult;
      try {
        const res = await checkInTicket({ slug, code: value, method });
        if (!res.ok) r = { tone: "error", title: "Couldn't check", text: res.error };
        else {
          const who = [res.name, res.ticketType].filter(Boolean).join(" · ");
          if (res.outcome === "success") {
            if (res.ticketId) setLocal((l) => ({ ...l, [res.ticketId!]: lagosNow() }));
            r = { tone: "ok", title: "Checked in", text: who || "Ticket accepted." };
          } else if (res.outcome === "duplicate") {
            const t = res.checkedInAt ? new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" }).format(new Date(res.checkedInAt)) : "earlier";
            r = { tone: "warn", title: "Ticket Used", text: `${who || "This ticket"} was already checked in at ${t}. It can't be used again.` };
          } else if (res.outcome === "wrong_event") r = { tone: "error", title: "Wrong event", text: `This ticket is for a different event, not ${event?.title ?? "this one"}.` };
          else if (res.outcome === "cancelled") r = { tone: "error", title: "Ticket cancelled", text: `${who || "This ticket"} was cancelled or refunded.` };
          else r = { tone: "error", title: "Ticket not found", text: `No ticket matches "${value}".` };
        }
      } catch {
        r = { tone: "error", text: "Something went wrong. Check your connection and try again." };
      }
      setResult(r);
      setChecking(false);
      beep(r.tone);
      if (navigator.vibrate) navigator.vibrate(r.tone === "ok" ? 80 : [120, 60, 120]);
      scanner.hold();
      refresh();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slug, event?.title, refresh],
  );
  const scanner = useQrScanner((value) => handle(value, "qr"));
  const { video, canvas, cam, camError, torch, start, stop, toggleTorch } = scanner;

  // The camera runs while check-in is on, and stops when it is ended or the page is left.
  useEffect(() => {
    if (open && active) void start();
    else stop();
    return stop;
  }, [open, active, start, stop]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = code.trim();
    if (!value) {
      setResult({ tone: "error", text: "Enter or scan a ticket code." });
      input.current?.focus();
      return;
    }
    setCode("");
    await handle(value, "manual");
    input.current?.focus();
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-[#E4DAF6] bg-white p-8 text-center">
        <h1 className="text-xl font-extrabold text-[#14122B]">We couldn&apos;t find that event</h1>
        <p className="mt-2 text-sm text-[#5B5B70]">It may have been removed, or it isn&apos;t yours.</p>
        <Link href="/dashboard/tickets?section=check-ins" className="mt-5 inline-flex h-11 items-center rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] px-5 text-sm font-bold text-white">
          Back to check-ins
        </Link>
      </div>
    );
  }

  const st = STATUS[event.status as keyof typeof STATUS] ?? STATUS.Upcoming;
  const back = `/dashboard/tickets?event=${slug}&section=check-ins`;
  const scanning = open && active;

  return (
    <div className="mx-auto max-w-[96rem] space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Link href={back} aria-label="Back to check-ins" className="grid size-10 shrink-0 place-items-center rounded-full bg-[#F1EAFE] text-[#6A12B8] outline-none hover:bg-[#E6DAFC] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <h1 className="min-w-0 flex-1 text-2xl font-extrabold tracking-tight text-[#14122B] sm:text-3xl">Check-in</h1>
        <span className={cn("inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold", st.pill)}>
          <span aria-hidden className={cn("size-2 rounded-full", st.dot)} /> {st.label}
        </span>
        {open && (
          <button
            type="button"
            onClick={() => setActive((v) => !v)}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#4B0F93] to-[#6A12B8] px-5 text-sm font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2"
          >
            {active ? <Square className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
            {active ? "End Check-in" : "Start Check-in"}
          </button>
        )}
      </div>

      <div className="max-w-xl">
        <EventSelect slugs={ticketEvents.map((t) => t.slug)} value={slug} onChange={(s) => router.push(`/dashboard/tickets/event/${s}/check-in`)} />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-0">
          <section className="flex items-center justify-between gap-2 overflow-hidden rounded-t-3xl bg-gradient-to-br from-[#F1E6FF] to-[#E6D6FB] px-5 pt-5 sm:px-8 sm:pt-7">
            <div className="pb-6">
              <h2 className="text-3xl font-extrabold tracking-tight text-[#14122B] sm:text-4xl">Scan Tickets</h2>
              <p className="mt-2 max-w-xs text-sm text-[#3C3A52] sm:text-base">Scan attendees&apos; QR codes to check them in for the event.</p>
            </div>
            <PhoneArt />
          </section>

          <section aria-label="Ticket scanner" className="rounded-b-3xl rounded-tr-3xl border border-[#E4DAF6] bg-white p-4 sm:p-6">
            {!open ? (
              <p className="rounded-2xl bg-[#F8F5FC] p-6 text-center text-sm font-semibold text-[#5B5B70]">{event.status === "Draft" ? "Publish this event before checking people in." : "This event was cancelled, so check-in is closed."}</p>
            ) : (
              <>
                <div className={cn("relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#14122B] sm:aspect-[16/10]", cam !== "on" && "grid place-items-center")}>
                  <video ref={video} playsInline muted className={cn("size-full object-cover", cam !== "on" && "hidden")} />
                  <canvas ref={canvas} className="hidden" />
                  {cam === "on" && (
                    <>
                      <span aria-hidden className="pointer-events-none absolute inset-[16%] rounded-3xl shadow-[0_0_0_999px_rgba(20,18,43,0.4)]" />
                      <span aria-hidden className="pointer-events-none absolute inset-[16%]">
                        {["left-0 top-0 rounded-tl-3xl border-l-4 border-t-4", "right-0 top-0 rounded-tr-3xl border-r-4 border-t-4", "bottom-0 left-0 rounded-bl-3xl border-b-4 border-l-4", "bottom-0 right-0 rounded-br-3xl border-b-4 border-r-4"].map((c) => (
                          <span key={c} className={cn("absolute size-12 border-white", c)} />
                        ))}
                      </span>
                      <p className="absolute inset-x-0 bottom-3 mx-auto flex w-fit items-center gap-2 rounded-full bg-black/45 px-3 py-1.5 text-sm font-medium text-white">
                        <QrCode className="size-4" aria-hidden /> Align the QR code within the frame
                      </p>
                    </>
                  )}
                  {torch !== "none" && (
                    <button type="button" onClick={() => void toggleTorch()} aria-pressed={torch === "on"} aria-label="Flashlight" className={cn("absolute right-3 top-3 grid size-11 place-items-center rounded-full text-white outline-none focus-visible:ring-2 focus-visible:ring-white", torch === "on" ? "bg-[#6D28F2]" : "bg-black/45")}>
                      <Flashlight className="size-5" aria-hidden />
                    </button>
                  )}
                  {cam === "starting" && (
                    <p className="flex items-center gap-2 text-sm font-semibold text-white">
                      <Loader2 className="size-4 animate-spin" aria-hidden /> Starting camera…
                    </p>
                  )}
                  {cam === "error" && (
                    <div className="px-6 text-center text-white">
                      <CameraOff className="mx-auto size-8" aria-hidden />
                      <p className="mt-2 text-sm">{camError}</p>
                      <button type="button" onClick={() => void start()} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-bold text-[#3E0A78] outline-none focus-visible:ring-2 focus-visible:ring-white">
                        <Camera className="size-4" aria-hidden /> Try again
                      </button>
                    </div>
                  )}
                  {cam === "idle" && (
                    <div className="px-6 text-center text-white">
                      <CameraOff className="mx-auto size-8 text-white/70" aria-hidden />
                      <p className="mt-2 text-sm font-semibold">{scanning ? "Camera is off" : "Check-in ended. Camera is off."}</p>
                      {!active && (
                        <button type="button" onClick={() => setActive(true)} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-bold text-[#3E0A78] outline-none focus-visible:ring-2 focus-visible:ring-white">
                          <Play className="size-4" aria-hidden /> Start Check-in
                        </button>
                      )}
                    </div>
                  )}
                  {checking && (
                    <div className="absolute inset-0 grid place-items-center bg-[#14122B]/55">
                      <Loader2 className="size-9 animate-spin text-white" aria-label="Checking ticket" />
                    </div>
                  )}
                </div>

                <div role="status" aria-live="polite" className="min-h-[5.5rem]">
                  {result && (
                    <div className={cn("mt-4 flex items-start gap-3 rounded-2xl px-4 py-4", tones[result.tone].box)}>
                      {(() => {
                        const Icon = tones[result.tone].Icon;
                        return <Icon className="mt-0.5 size-7 shrink-0" aria-hidden />;
                      })()}
                      <div className="min-w-0">
                        <p className="text-lg font-extrabold">{result.title ?? tones[result.tone].title}</p>
                        <p className="text-sm font-semibold break-words">{result.text}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="my-3 flex items-center gap-4 text-lg font-bold text-[#14122B]" aria-hidden>
                  <span className="h-px flex-1 bg-[#D8C9F3]" /> or <span className="h-px flex-1 bg-[#D8C9F3]" />
                </div>

                <form onSubmit={submit} className="flex gap-3">
                  <label htmlFor="station-code" className="sr-only">
                    Ticket code
                  </label>
                  <div className="flex h-14 min-w-0 flex-1 items-center gap-3 rounded-xl border border-[#D8C9F3] px-4 focus-within:border-[#6D28F2] focus-within:ring-2 focus-within:ring-[#6D28F2]/25">
                    <TicketCheck className="size-5 shrink-0 text-[#6A12B8]" aria-hidden />
                    <input id="station-code" ref={input} autoComplete="off" autoCapitalize="characters" spellCheck={false} value={code} onChange={(e) => setCode(e.target.value)} placeholder="Enter ticket code" className="w-0 min-w-0 flex-1 bg-transparent font-medium outline-none placeholder:font-normal placeholder:text-[#8A86A0]" />
                  </div>
                  <button type="submit" disabled={checking} className="h-14 rounded-xl bg-gradient-to-r from-[#4B0F93] to-[#6A12B8] px-6 text-base font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:opacity-60">
                    Check In
                  </button>
                </form>
              </>
            )}
          </section>
        </div>

        <div className="min-w-0 space-y-5">
          <section aria-label="Check-in totals" className="grid grid-cols-3 gap-3 rounded-3xl border border-[#E4DAF6] bg-white/60 p-3 sm:gap-4 sm:p-4">
            <Tile label="Total Tickets" value={total} Icon={Users} />
            <Tile label="Checked In" value={done} Icon={Check} />
            <Tile label="Remaining" value={total - done} Icon={TicketCheck} />
          </section>

          <section aria-labelledby="rc-title" className="rounded-3xl border border-[#E4DAF6] bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 id="rc-title" className="text-2xl font-extrabold tracking-tight text-[#14122B]">
                Recent Check-ins
              </h2>
              <Link href={back} className="inline-flex items-center gap-1.5 text-sm font-bold text-[#4B0F93] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
                View All <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
            {recent.length === 0 ? (
              <p className="mt-4 rounded-2xl bg-[#F8F5FC] p-6 text-center text-sm text-[#5B5B70]">No one has checked in yet. Scan a ticket to get started.</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#EFE8FA]">
                {recent.map((a) => (
                  <li key={a.id} className="flex items-center gap-3 py-3.5">
                    <Avatar name={a.name} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-[#14122B]">{a.name}</p>
                      <p className="truncate text-sm text-[#5B5B70]">{a.ticketType}</p>
                    </div>
                    <time className="shrink-0 text-sm text-[#5B5B70]">{formatClock(a.checkedInAt!)}</time>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#DDF5E8] px-2.5 py-1.5 text-sm font-bold text-[#0B7A3B]">
                      <Check className="size-4" aria-hidden /> <span className="max-sm:sr-only">Checked in</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
