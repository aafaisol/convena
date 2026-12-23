"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Link2, Mail, MessageCircle, Share2, X } from "lucide-react";

import { cn } from "@/lib/utils";

/** The public link for an event on whatever address the site is running on. */
export function useEventUrl(slug: string) {
  const [url, setUrl] = useState(`/events/${slug}`);
  useEffect(() => setUrl(`${window.location.origin}/events/${slug}`), [slug]);
  return url;
}

const btn =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#E4DAF6] bg-white px-4 text-sm font-semibold text-[#14122B] outline-none transition-colors hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]";

/** Copy box plus one-tap share buttons for an event's public link. */
export function ShareEvent({ slug, title, className }: { slug: string; title: string; className?: string }) {
  const url = useEventUrl(slug);
  const [copied, setCopied] = useState(false);
  const [canNative, setCanNative] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => setCanNative(typeof navigator !== "undefined" && typeof navigator.share === "function"), []);

  const text = `Get your ticket for ${title}`;
  const enc = encodeURIComponent;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      input.current?.select();
      document.execCommand("copy");
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className={className}>
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor={`share-${slug}`} className="sr-only">
          Event link
        </label>
        <div className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-[#E4DAF6] bg-[#FBF8FF] px-3">
          <Link2 className="size-4 shrink-0 text-[#6A12B8]" aria-hidden />
          <input id={`share-${slug}`} ref={input} readOnly value={url} onFocus={(e) => e.currentTarget.select()} className="w-0 min-w-0 flex-1 bg-transparent text-sm text-[#14122B] outline-none" />
        </div>
        <button type="button" onClick={copy} className={cn("inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] px-5 text-sm font-bold text-white outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2")}>
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>
      <p role="status" className="sr-only">
        {copied ? "Link copied" : ""}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <a className={btn} target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${enc(`${text} ${url}`)}`}>
          <MessageCircle className="size-4 text-[#1FA855]" aria-hidden /> WhatsApp
        </a>
        <a className={btn} target="_blank" rel="noopener noreferrer" href={`https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(url)}`}>
          <X className="size-4" aria-hidden /> X
        </a>
        <a className={btn} target="_blank" rel="noopener noreferrer" href={`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`}>
          <Share2 className="size-4 text-[#1877F2]" aria-hidden /> Facebook
        </a>
        <a className={btn} href={`mailto:?subject=${enc(title)}&body=${enc(`${text}\n${url}`)}`}>
          <Mail className="size-4" aria-hidden /> Email
        </a>
        {canNative && (
          <button type="button" className={btn} onClick={() => navigator.share({ title, text, url }).catch(() => {})}>
            <Share2 className="size-4" aria-hidden /> More…
          </button>
        )}
      </div>
    </div>
  );
}

/** A modal around ShareEvent, opened from the events list. */
export function ShareDialog({ slug, title, live, onClose }: { slug: string; title: string; live: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl p-0 backdrop:bg-[#14122B]/50">
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#14122B]">Share your event</h2>
            <p className="mt-1 text-sm text-[#5B5B70]">{title}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-9 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        {!live && <p className="mt-3 rounded-lg bg-[#FFF1D6] px-3 py-2 text-sm font-medium text-[#9A5B00]">This link opens once your event is published.</p>}
        <ShareEvent slug={slug} title={title} className="mt-4" />
      </div>
    </dialog>
  );
}
