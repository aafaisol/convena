"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LockKeyhole } from "lucide-react";

import { unlockScanner } from "@/app/actions/door-staff";

export function PinForm({ token, eventTitle, label, locked }: { token: string; eventTitle: string; label: string; locked: boolean }) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState(locked ? "Too many wrong PINs. Wait 15 minutes, or ask the organizer for a new pass." : "");
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    start(async () => {
      const r = await unlockScanner({ token, pin });
      if (!r.ok) {
        setError(r.error);
        setPin("");
        return;
      }
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="mt-6 rounded-2xl border border-[#E4DAF6] bg-white p-6 shadow-sm">
      <span className="grid size-12 place-items-center rounded-2xl bg-[#F1EAFE] text-[#6A12B8]">
        <LockKeyhole className="size-6" aria-hidden />
      </span>
      <h1 className="mt-4 text-xl font-extrabold text-[#14122B]">Door scanner</h1>
      <p className="mt-1 text-sm text-[#5B5B70]">
        {eventTitle} · {label}
      </p>
      <label htmlFor="pin" className="mt-5 block text-sm font-bold text-[#14122B]">
        Enter the 6-digit PIN
      </label>
      <input
        id="pin"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{6}"
        maxLength={6}
        value={pin}
        onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
        aria-describedby={error ? "pin-error" : undefined}
        aria-invalid={!!error}
        className="mt-1.5 h-14 w-full rounded-xl border border-[#E4DAF6] px-4 text-center text-2xl font-extrabold tracking-[0.5em] outline-none focus:border-[#6D28F2] focus:ring-2 focus:ring-[#6D28F2]/25"
      />
      {error && (
        <p id="pin-error" role="alert" className="mt-3 rounded-xl bg-[#FFE3E1] px-3.5 py-2.5 text-sm font-semibold text-[#B42318]">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending || pin.length !== 6} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] text-sm font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:opacity-60">
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Unlock scanner
      </button>
    </form>
  );
}
