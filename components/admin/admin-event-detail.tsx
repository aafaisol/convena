"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BadgeCheck, CalendarDays, Clock, ExternalLink, Mail, MapPin, Phone, Ticket, User, Video } from "lucide-react";

import { reviewEvents } from "@/app/actions/admin-review";
import { RichText } from "@/components/dashboard/rich-text";
import { ShareEvent } from "@/components/share-event";
import type { AdminEventDetail } from "@/lib/admin-queries-types";
import { formatNaira } from "@/lib/dashboard-data";
import { cn } from "@/lib/utils";

const card = "rounded-2xl border border-[#EDE5FA] bg-white p-5 shadow-[0_8px_24px_-16px_rgba(62,10,120,0.25)] sm:p-6";

const STATUS: Record<AdminEventDetail["status"], { label: string; cls: string }> = {
  draft: { label: "Draft", cls: "bg-[#ECEBF2] text-[#4A4862]" },
  pending_review: { label: "Pending Review", cls: "bg-[#FFF1D6] text-[#9A5B00]" },
  published: { label: "Published", cls: "bg-[#E4F7EE] text-[#0B7A3B]" },
  ongoing: { label: "Ongoing", cls: "bg-[#E4EEFF] text-[#1D4FB8]" },
  completed: { label: "Completed", cls: "bg-[#F1EAFE] text-[#5B1FD1]" },
  cancelled: { label: "Cancelled", cls: "bg-[#FFE3E1] text-[#B42318]" },
};
const ORDER_STATUS: Record<string, string> = { paid: "Paid", pending: "Pending", failed: "Failed", cancelled: "Cancelled", refunded: "Refunded", partially_refunded: "Part refunded" };

function fmt(iso: string | null, tz: string, opts: Intl.DateTimeFormatOptions) {
  if (!iso) return "Not set";
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone: tz, ...opts }).format(new Date(iso));
  } catch {
    return "Not set";
  }
}
const dateOpts: Intl.DateTimeFormatOptions = { weekday: "short", month: "short", day: "numeric", year: "numeric" };
const timeOpts: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" };

export function AdminEventDetail({ event: e }: { event: AdminEventDetail }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [message, setMessage] = useState("");
  const st = STATUS[e.status];
  const live = ["published", "ongoing", "completed"].includes(e.status);

  function review(change: "approve" | "send-back") {
    start(async () => {
      const res = await reviewEvents([e.slug], change);
      setMessage(res.ok ? (res.changed ? (change === "approve" ? "Event approved and published." : "Event sent back to the organizer.") : "This event was already reviewed.") : res.message);
      router.refresh();
    });
  }

  const stats = [
    { label: "Tickets Sold", value: e.totals.ticketsSold.toLocaleString("en-US") },
    { label: "Revenue", value: formatNaira(e.totals.revenue) },
    { label: "Platform Fees", value: formatNaira(e.totals.fees) },
    { label: "Checked In", value: `${e.totals.checkedIn.toLocaleString("en-US")} / ${e.totals.ticketsSold.toLocaleString("en-US")}` },
  ];
  const place = e.format === "online" ? "Online event" : [e.venue, e.city].filter(Boolean).join(", ") || "Not set";

  return (
    <div className="mx-auto max-w-[96rem] space-y-5">
      <Link href="/admin/events" className="inline-flex items-center gap-2 text-sm font-semibold text-[#6A12B8] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
        <ArrowLeft className="size-4" aria-hidden /> Back to events
      </Link>

      <section className={cn(card, "overflow-hidden p-0 sm:p-0")}>
        <div className="relative aspect-[16/5] bg-gradient-to-br from-[#6A12B8] to-[#B01DC9]">
          {e.image ? <Image src={e.image} alt="" fill unoptimized sizes="100vw" className="object-cover" /> : <Ticket aria-hidden className="absolute top-1/2 left-1/2 size-16 -translate-x-1/2 -translate-y-1/2 text-white/25" strokeWidth={1.25} />}
        </div>
        <div className="flex flex-wrap items-start justify-between gap-4 p-5 sm:p-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn("rounded-full px-3 py-1 text-xs font-bold", st.cls)}>{st.label}</span>
              <span className="rounded-full bg-[#F1EAFE] px-3 py-1 text-xs font-bold text-[#6A12B8]">{e.category}</span>
              {e.visibility !== "public" && <span className="rounded-full bg-[#ECEBF2] px-3 py-1 text-xs font-bold text-[#4A4862] capitalize">{e.visibility}</span>}
            </div>
            <h1 className="mt-3 text-2xl font-extrabold text-[#14122B] sm:text-3xl">{e.title}</h1>
            {e.summary && <p className="mt-1 text-[#5B5B70]">{e.summary}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {live && (
              <Link href={`/events/${e.slug}`} target="_blank" className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#E4DAF6] px-4 text-sm font-bold text-[#6A12B8] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
                <ExternalLink className="size-4" aria-hidden /> View public page
              </Link>
            )}
            {e.status === "pending_review" && (
              <>
                <button type="button" disabled={busy} onClick={() => review("send-back")} className="h-11 rounded-xl border border-[#E4DAF6] px-4 text-sm font-bold text-[#14122B] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:opacity-60">
                  Send back
                </button>
                <button type="button" disabled={busy} onClick={() => review("approve")} className="h-11 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] px-5 text-sm font-bold text-white outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:opacity-60">
                  Approve &amp; publish
                </button>
              </>
            )}
          </div>
        </div>
        <p role="status" className={cn("px-5 pb-4 text-sm font-medium text-[#0B7A3B] sm:px-6", !message && "sr-only")}>
          {message}
        </p>
      </section>

      <section aria-label="Event summary" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map((s) => (
          <article key={s.label} className={card}>
            <h2 className="text-sm font-semibold text-[#5B5B70]">{s.label}</h2>
            <p className="mt-1 truncate text-2xl font-extrabold text-[#14122B]">{s.value}</p>
          </article>
        ))}
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <section className={card}>
            <h2 className="text-xl font-extrabold text-[#14122B]">Event details</h2>
            <ul className="mt-4 space-y-3 text-[#14122B]">
              <li className="flex items-start gap-3">
                <CalendarDays className="mt-0.5 size-5 shrink-0 text-[#6A12B8]" aria-hidden /> {fmt(e.startsAt, e.timezone, dateOpts)}
                {e.endsAt && fmt(e.endsAt, e.timezone, dateOpts) !== fmt(e.startsAt, e.timezone, dateOpts) && ` – ${fmt(e.endsAt, e.timezone, dateOpts)}`}
              </li>
              <li className="flex items-start gap-3">
                <Clock className="mt-0.5 size-5 shrink-0 text-[#6A12B8]" aria-hidden /> {fmt(e.startsAt, e.timezone, timeOpts)}
                {e.endsAt && ` – ${fmt(e.endsAt, e.timezone, timeOpts)}`} <span className="text-[#5B5B70]">({e.timezone})</span>
              </li>
              <li className="flex items-start gap-3">
                {e.format === "online" ? <Video className="mt-0.5 size-5 shrink-0 text-[#6A12B8]" aria-hidden /> : <MapPin className="mt-0.5 size-5 shrink-0 text-[#6A12B8]" aria-hidden />}
                <span>
                  {place} <span className="text-[#5B5B70] capitalize">· {e.format}</span>
                  {e.address && e.format !== "online" && <span className="block text-sm text-[#5B5B70]">{e.address}</span>}
                  {e.onlineUrl && <span className="block text-sm break-all text-[#5B5B70]">{e.onlineUrl}</span>}
                </span>
              </li>
            </ul>
            {e.description && <RichText text={e.description} className="mt-5 space-y-3 border-t border-[#EDE5FA] pt-5 text-[#3A3852]" />}
            <dl className="mt-5 grid gap-x-6 gap-y-2 border-t border-[#EDE5FA] pt-5 text-sm sm:grid-cols-2">
              <div className="flex justify-between gap-3"><dt className="text-[#5B5B70]">Created</dt><dd className="font-medium">{fmt(e.createdAt, "Africa/Lagos", dateOpts)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-[#5B5B70]">Published</dt><dd className="font-medium">{e.publishedAt ? fmt(e.publishedAt, "Africa/Lagos", dateOpts) : "Not yet"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-[#5B5B70]">Commission</dt><dd className="font-medium">{e.commissionRate === null ? "Platform default" : `${e.commissionRate}%`}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-[#5B5B70]">Orders</dt><dd className="font-medium">{e.totals.paidOrders} paid of {e.totals.orders}</dd></div>
            </dl>
          </section>

          <section className={card}>
            <h2 className="text-xl font-extrabold text-[#14122B]">Ticket types</h2>
            {e.tickets.length === 0 ? (
              <p className="mt-3 text-sm text-[#5B5B70]">This event has no ticket types.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[34rem] text-left text-sm">
                  <thead>
                    <tr className="bg-[#F6F1FD] text-[#14122B]">
                      {["Ticket", "Price", "Sold", "Revenue", "Status"].map((h) => (
                        <th key={h} scope="col" className="px-3 py-3 font-bold first:rounded-l-lg last:rounded-r-lg">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDE5FA]">
                    {e.tickets.map((t) => (
                      <tr key={t.id}>
                        <td className="px-3 py-3 font-bold text-[#14122B]">{t.name}</td>
                        <td className="px-3 py-3">{t.price === 0 ? "Free" : formatNaira(t.price)}</td>
                        <td className="px-3 py-3">{t.sold.toLocaleString("en-US")} / {t.unlimited ? "∞" : t.quantity.toLocaleString("en-US")}</td>
                        <td className="px-3 py-3">{formatNaira(t.revenue)}</td>
                        <td className="px-3 py-3 capitalize">{t.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className={card}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-extrabold text-[#14122B]">Recent orders</h2>
              <Link href="/admin/orders" className="text-sm font-semibold text-[#6A12B8] hover:underline">All orders</Link>
            </div>
            {e.recentOrders.length === 0 ? (
              <p className="mt-3 text-sm text-[#5B5B70]">No orders for this event yet.</p>
            ) : (
              <ul className="mt-4 divide-y divide-[#EDE5FA]">
                {e.recentOrders.map((o) => (
                  <li key={o.reference} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 text-sm">
                    <span className="min-w-0">
                      <span className="block font-bold text-[#14122B]">{o.buyer}</span>
                      <span className="block truncate text-xs text-[#5B5B70]">{o.reference} · {o.tickets} {o.tickets === 1 ? "ticket" : "tickets"} · {o.placedAt.replace("T", " ")}</span>
                    </span>
                    <span className="text-right">
                      <span className="block font-bold text-[#14122B]">{formatNaira(o.amount)}</span>
                      <span className="block text-xs text-[#5B5B70]">{ORDER_STATUS[o.status] ?? o.status}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="min-w-0 space-y-5">
          <section className={card}>
            <h2 className="text-xl font-extrabold text-[#14122B]">Organizer</h2>
            <p className="mt-3 flex items-center gap-2 text-lg font-bold text-[#14122B]">
              {e.organizer.name}
              {e.organizer.verified && <BadgeCheck className="size-5 text-[#6A12B8]" aria-label="Verified" />}
            </p>
            {e.organizer.status !== "active" && <p className="mt-1 text-sm font-semibold text-[#B42318]">Account suspended</p>}
            <ul className="mt-3 space-y-2 text-sm text-[#14122B]">
              {e.organizer.contactName && <li className="flex items-center gap-2"><User className="size-4 text-[#6A12B8]" aria-hidden /> {e.organizer.contactName}</li>}
              {e.organizer.email && <li className="flex items-center gap-2 break-all"><Mail className="size-4 shrink-0 text-[#6A12B8]" aria-hidden /> {e.organizer.email}</li>}
              {e.organizer.phone && <li className="flex items-center gap-2"><Phone className="size-4 text-[#6A12B8]" aria-hidden /> {e.organizer.phone}</li>}
            </ul>
          </section>

          {live && (
            <section className={card}>
              <h2 className="text-xl font-extrabold text-[#14122B]">Public link</h2>
              <ShareEvent slug={e.slug} title={e.title} className="mt-4" />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
