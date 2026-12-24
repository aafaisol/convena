"use client";

import { useState, useTransition } from "react";
import { Loader2, Mail } from "lucide-react";

import { resendTickets } from "@/app/actions/orders";

export function ResendTickets({ reference, token, email, alreadySent }: { reference: string; token: string; email: string; alreadySent: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div className="rounded-2xl bg-[#F1EAFE] p-4 sm:p-5 print:hidden">
      <div className="flex items-center gap-4">
        <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-[#E4D6FB] text-[#4B0F93]"><Mail className="size-6" /></span>
        <div className="min-w-0">
          <p className="text-lg font-extrabold text-[#14122B]">{alreadySent ? "Ticket sent to your email" : "Sending your ticket by email"}</p>
          <p className="text-sm text-[#3A3852]">{alreadySent ? "A copy of your ticket has been sent to" : "A copy of your ticket is on its way to"} <b className="break-all text-[#14122B]">{email}</b></p>
        </div>
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await resendTickets(reference, token);
            setMsg(r.ok ? { ok: true, text: "Sent. Check your inbox (and spam)." } : { ok: false, text: r.error });
          })
        }
        className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-[#4B0F93] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:opacity-60"
      >
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Email it again
      </button>
      <p role="status" className={msg?.ok ? "mt-1 text-sm font-semibold text-[#0B7A3B]" : "mt-1 text-sm font-semibold text-[#B42318]"}>{msg?.text}</p>
    </div>
  );
}
