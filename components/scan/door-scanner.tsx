"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, ScanLine, Search } from "lucide-react";

import { checkInFound, findAttendee, scanWithPass, scannerProgress, type FindRow, type PassScan } from "@/app/actions/door-staff";
import { ScannerDialog, type ScanMethod, type ScanResult } from "@/components/dashboard/scanner-dialog";

const stamp = (iso: string | null) => (iso ? new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" }).format(new Date(iso)) : "earlier");

function toResult(r: PassScan, code?: string): ScanResult {
  if (!r.ok) return { tone: "error", title: "Couldn't check", text: r.error };
  const who = [r.name, r.ticketType].filter(Boolean).join(" · ");
  if (r.outcome === "success") return { tone: "ok", title: "Checked in", text: who || "Ticket accepted." };
  if (r.outcome === "duplicate") return { tone: "warn", title: "Ticket Used", text: `${who || "This ticket"} was already checked in at ${stamp(r.checkedInAt)}. It can't be used again.` };
  if (r.outcome === "wrong_event") return { tone: "error", title: "Wrong event", text: "This ticket is for a different event." };
  if (r.outcome === "cancelled") return { tone: "error", title: "Ticket cancelled", text: `${who || "This ticket"} was cancelled or refunded.` };
  return { tone: "error", title: "Ticket not found", text: code ? `No ticket matches "${code}".` : "No ticket matches that code." };
}

export function DoorScanner({ token, eventTitle, label, expiresAt, initial }: { token: string; eventTitle: string; label: string; expiresAt: string; initial: { done: number; total: number } }) {
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState(initial);
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<FindRow[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [msg, setMsg] = useState<ScanResult | null>(null);
  const [busyId, setBusyId] = useState("");

  const refresh = async () => {
    const p = await scannerProgress(token);
    if (p) setProgress(p);
  };
  useEffect(() => {
    const id = window.setInterval(() => document.visibilityState === "visible" && void refresh(), 20000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function scan(code: string, method: ScanMethod): Promise<ScanResult> {
    const r = await scanWithPass({ token, code, method });
    void refresh();
    return toResult(r, code);
  }

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setSearching(true);
    const r = await findAttendee({ token, query });
    setSearching(false);
    if (!r.ok) {
      setRows(null);
      setMsg({ tone: "error", text: r.error });
      return;
    }
    setRows(r.rows);
  }

  async function checkIn(row: FindRow) {
    setBusyId(row.id);
    const r = await checkInFound({ token, ticketId: row.id });
    setBusyId("");
    const res = toResult(r);
    setMsg(res);
    if (r.ok && (r.outcome === "success" || r.outcome === "duplicate")) setRows((list) => list?.map((x) => (x.id === row.id ? { ...x, checkedIn: true } : x)) ?? null);
    void refresh();
  }

  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;
  const tone = { ok: "bg-[#E4F7EE] text-[#0B7A3B]", warn: "bg-[#FFF1D6] text-[#9A5B00]", error: "bg-[#FFE3E1] text-[#B42318]" } as const;

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-[#E4DAF6] bg-white p-5 shadow-sm">
        <p className="text-xs font-bold tracking-wide text-[#6A12B8] uppercase">{label}</p>
        <h1 className="mt-1 text-xl leading-tight font-extrabold text-[#14122B]">{eventTitle}</h1>
        <div className="mt-4 flex items-baseline justify-between">
          <p className="text-sm font-semibold text-[#14122B]">Checked in</p>
          <p className="text-sm font-bold text-[#14122B]">
            {progress.done.toLocaleString("en-US")} / {progress.total.toLocaleString("en-US")} ({pct}%)
          </p>
        </div>
        <div role="progressbar" aria-label="Check-in progress" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#EFE8FA]">
          <div className="h-full rounded-full bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] transition-[width]" style={{ width: `${pct}%` }} />
        </div>
        <button type="button" onClick={() => setOpen(true)} className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] text-base font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2">
          <ScanLine className="size-5" aria-hidden /> Scan a ticket
        </button>
      </section>

      <section className="rounded-2xl border border-[#E4DAF6] bg-white p-5 shadow-sm">
        <h2 className="text-lg font-extrabold text-[#14122B]">Ticket won&apos;t scan?</h2>
        <p className="text-sm text-[#5B5B70]">Search by name. You&apos;ll see first name and last initial only.</p>
        <form onSubmit={search} role="search" className="mt-3 flex gap-2">
          <label htmlFor="find" className="sr-only">
            Attendee name
          </label>
          <input id="find" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" placeholder="Type a name" className="h-12 w-0 min-w-0 flex-1 rounded-xl border border-[#E4DAF6] px-4 font-medium outline-none placeholder:font-normal placeholder:text-[#8A86A0] focus:border-[#6D28F2] focus:ring-2 focus:ring-[#6D28F2]/25" />
          <button type="submit" disabled={searching} aria-label="Search" className="grid h-12 w-12 place-items-center rounded-xl bg-[#F1EAFE] text-[#5B1FD1] outline-none hover:bg-[#E7DBFC] focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:opacity-60">
            {searching ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Search className="size-5" aria-hidden />}
          </button>
        </form>

        <div role="status" aria-live="polite">
          {msg && (
            <p className={`mt-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${tone[msg.tone]}`}>
              {msg.title ? `${msg.title}. ` : ""}
              {msg.text}
            </p>
          )}
        </div>
        {rows && rows.length === 0 && <p className="mt-3 text-sm text-[#5B5B70]">No attendee found with that name.</p>}
        {rows && rows.length > 0 && (
          <ul className="mt-3 divide-y divide-[#EDE5FA]">
            {rows.map((r) => (
              <li key={r.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-[#14122B]">{r.name}</p>
                  <p className="truncate text-sm text-[#5B5B70]">{r.ticketType}</p>
                </div>
                {r.checkedIn ? (
                  <span className="flex items-center gap-1 rounded-full bg-[#D3F2E2] px-3 py-1.5 text-sm font-bold text-[#0B7A3B]">
                    <Check className="size-4" aria-hidden /> In
                  </span>
                ) : (
                  <button type="button" disabled={busyId === r.id} onClick={() => void checkIn(r)} className="h-10 rounded-lg bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] px-4 text-sm font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:opacity-60">
                    {busyId === r.id ? "Checking…" : "Check in"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="px-1 text-center text-xs text-[#5B5B70]">This pass works until {stamp(expiresAt)}.</p>
      <ScannerDialog open={open} onClose={() => setOpen(false)} onScan={scan} />
    </div>
  );
}
