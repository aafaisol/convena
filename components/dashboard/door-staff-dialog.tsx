"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Check, Copy, Loader2, UsersRound, X } from "lucide-react";

import { createScannerPass, listScannerPasses, revokeScannerPass, type PassRow } from "@/app/actions/door-staff";
import { cn } from "@/lib/utils";

const stamp = (iso: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" }).format(new Date(iso));

function CopyButton({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setDone(true);
          window.setTimeout(() => setDone(false), 1800);
        } catch {
          /* the text is on screen to copy by hand */
        }
      }}
      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-white px-3 text-sm font-bold text-[#5B1FD1] outline-none hover:bg-[#FBF8FF] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
    >
      {done ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      {done ? "Copied" : label}
    </button>
  );
}

/** Organizer: give door staff a scanner link + PIN without an account. The link and PIN are shown once, right after creating. */
export function DoorStaffDialog({ open, onClose, slug, eventTitle }: { open: boolean; onClose: () => void; slug: string; eventTitle: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [passes, setPasses] = useState<PassRow[] | null>(null);
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");
  const [fresh, setFresh] = useState<{ url: string; pin: string; label: string; expiresAt: string } | null>(null);
  const [pending, start] = useTransition();
  const [revoking, setRevoking] = useState("");

  const load = useCallback(async () => {
    const r = await listScannerPasses(slug);
    if (r.ok) setPasses(r.passes);
    else setError(r.error);
  }, [slug]);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      setLabel("");
      setError("");
      setFresh(null);
      setPasses(null);
      d.showModal();
      void load();
    }
    if (!open && d.open) d.close();
  }, [open, load]);

  function create(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    start(async () => {
      const r = await createScannerPass({ slug, label });
      if (!r.ok) return setError(r.error);
      setFresh({ url: `${window.location.origin}/scan/${r.token}`, pin: r.pin, label: r.label, expiresAt: r.expiresAt });
      setLabel("");
      void load();
    });
  }

  async function revoke(p: PassRow) {
    if (!window.confirm(`Turn off “${p.label}”? Anyone using it will be stopped at their next scan.`)) return;
    setRevoking(p.id);
    const r = await revokeScannerPass({ slug, id: p.id });
    setRevoking("");
    if (!r.ok) setError(r.error);
    await load();
  }

  const input = "h-12 w-0 min-w-0 flex-1 rounded-xl border border-[#E4DAF6] px-4 font-medium outline-none placeholder:font-normal placeholder:text-[#8A86A0] focus:border-[#6D28F2] focus:ring-2 focus:ring-[#6D28F2]/25";

  return (
    <dialog
      ref={dialog}
      aria-labelledby="ds-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) onClose();
      }}
      className="m-auto max-h-[calc(100dvh-1rem)] w-[min(34rem,calc(100vw-1rem))] overflow-y-auto rounded-2xl border border-[#E4DAF6] bg-white p-0 text-[#14122B] shadow-2xl backdrop:bg-[#14122B]/50"
    >
      <div className="p-4 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
            <UsersRound className="size-6" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="ds-title" className="text-xl font-extrabold">
              Door staff access
            </h2>
            <p className="text-sm text-[#5B5B70]">
              Let helpers scan tickets for <span className="font-semibold">{eventTitle}</span> with a link and PIN. No account needed.
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-lg outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        {fresh ? (
          <div className="mt-5 rounded-2xl border border-[#D8C5F7] bg-[#F7F1FF] p-4">
            <p className="font-extrabold text-[#3E0A78]">“{fresh.label}” is ready</p>
            <p className="mt-1 text-sm text-[#4A4862]">Send the link and the PIN to your staff now. For safety we can&apos;t show them again.</p>
            <dl className="mt-3 space-y-2">
              <div className="flex items-center gap-2 rounded-xl bg-white p-2 pl-3">
                <div className="min-w-0 flex-1">
                  <dt className="text-xs font-bold text-[#5B5B70] uppercase">Link</dt>
                  <dd className="truncate text-sm font-semibold">{fresh.url}</dd>
                </div>
                <CopyButton value={fresh.url} label="Copy link" />
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-white p-2 pl-3">
                <div className="min-w-0 flex-1">
                  <dt className="text-xs font-bold text-[#5B5B70] uppercase">PIN</dt>
                  <dd className="text-xl font-extrabold tracking-[0.3em]">{fresh.pin}</dd>
                </div>
                <CopyButton value={fresh.pin} label="Copy PIN" />
              </div>
            </dl>
            <p className="mt-3 text-xs text-[#5B5B70]">Works until {stamp(fresh.expiresAt)} (24 hours after the event ends).</p>
            <button type="button" onClick={() => setFresh(null)} className="mt-3 text-sm font-bold text-[#5B1FD1] underline underline-offset-2">
              Done, make another
            </button>
          </div>
        ) : (
          <form onSubmit={create} className="mt-5">
            <label htmlFor="ds-label" className="mb-1.5 block text-sm font-bold">
              Name this pass
            </label>
            <div className="flex gap-2">
              <input id="ds-label" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={60} placeholder="e.g. Main gate" className={input} />
              <button type="submit" disabled={pending} className="inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] px-5 text-sm font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:opacity-60">
                {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Create
              </button>
            </div>
            <p className="mt-2 text-xs text-[#5B5B70]">Staff can scan and search by name (first name and last initial only). They can&apos;t see emails or undo check-ins.</p>
          </form>
        )}

        {error && (
          <p role="alert" className="mt-3 rounded-xl bg-[#FFE3E1] px-3.5 py-2.5 text-sm font-semibold text-[#B42318]">
            {error}
          </p>
        )}

        <h3 className="mt-6 text-sm font-extrabold">Passes for this event</h3>
        {passes === null ? (
          <p className="mt-2 text-sm text-[#5B5B70]">Loading…</p>
        ) : passes.length === 0 ? (
          <p className="mt-2 text-sm text-[#5B5B70]">No passes yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-[#EDE5FA]">
            {passes.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{p.label}</p>
                  <p className="text-xs text-[#5B5B70]">
                    {p.revokedAt ? "Turned off" : p.active ? `Active until ${stamp(p.expiresAt)}` : "Expired"}
                    {p.lastUsedAt ? ` · last scan ${stamp(p.lastUsedAt)}` : ""}
                  </p>
                </div>
                <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", p.active ? "bg-[#D3F2E2] text-[#0B7A3B]" : "bg-[#EFE8FA] text-[#5B5B70]")}>{p.active ? "Active" : p.revokedAt ? "Off" : "Expired"}</span>
                {p.active && (
                  <button type="button" disabled={revoking === p.id} onClick={() => void revoke(p)} className="h-9 rounded-lg border border-[#E4DAF6] px-3 text-sm font-bold text-[#B42318] outline-none hover:bg-[#FFF5F4] focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:opacity-60">
                    {revoking === p.id ? "Turning off…" : "Turn off"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </dialog>
  );
}
