"use client";

import { useState, useTransition } from "react";
import { Loader2, Mail } from "lucide-react";

import { resendTickets } from "@/app/actions/orders";

export function ResendTickets({ reference, token, email, alreadySent }: { reference: string; token: string; email: string; alreadySent: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div className="mt-6 rounded-2xl bg-[#F6F1FD] px-4 py-3 text-sm text-[#3A3852]">
      <p>{alreadySent ? <>We emailed your tickets to <b className="text-[#14122B]">{email}</b>.</> : <>Your tickets are being emailed to <b className="text-[#14122B]">{email}</b>.</>}</p>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await resendTickets(reference, token);
            setMsg(r.ok ? { ok: true, text: "Sent. Check your inbox (and spam)." } : { ok: false, text: r.error });
          })
        }
        className="mt-2 inline-flex items-center gap-2 font-bold text-[#4B0F93] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:opacity-60"
      >
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Mail className="size-4" aria-hidden />} Email them again
      </button>
      <p role="status" className={msg?.ok ? "mt-1 font-semibold text-[#0B7A3B]" : "mt-1 font-semibold text-[#B42318]"}>{msg?.text}</p>
    </div>
  );
}
