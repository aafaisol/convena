"use client";

import { useState } from "react";
import { Download, Share2, Ticket } from "lucide-react";

const secondary =
  "inline-flex h-14 flex-1 items-center justify-center gap-2.5 rounded-xl border-2 border-[#E4DAF6] bg-white px-5 font-bold text-[#4B0F93] outline-none transition-colors hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2";

/** View / download / share buttons for a paid order. Download uses the browser's print dialog ("Save as PDF"). */
export function OrderActions({ title, text }: { title: string; text: string }) {
  const [note, setNote] = useState("");

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setNote("Link copied. Anyone with it can see these tickets, so only share it with people you trust.");
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") setNote("We couldn't share that. Copy the page address instead.");
    }
  }

  return (
    <div className="mt-6 print:hidden">
      <a
        href="#tickets"
        className="flex h-14 w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#4B0F93] to-[#6A12B8] px-5 font-bold text-white shadow-[0_12px_28px_-14px_rgba(75,15,147,0.8)] outline-none hover:opacity-95 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2"
      >
        <Ticket className="size-5" aria-hidden /> View My Ticket
      </a>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
        <button type="button" onClick={() => window.print()} className={secondary}>
          <Download className="size-5" aria-hidden /> Download Ticket
        </button>
        <button type="button" onClick={share} className={secondary}>
          <Share2 className="size-5" aria-hidden /> Share Ticket
        </button>
      </div>
      <p role="status" className="mt-2 text-sm font-medium text-[#5B5B70]">{note}</p>
    </div>
  );
}
