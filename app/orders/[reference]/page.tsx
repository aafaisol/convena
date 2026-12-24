import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import QRCode from "qrcode";
import { CalendarDays, CalendarPlus, CheckCircle2, ChevronRight, Clock, MapPin, ReceiptText, RefreshCw, XCircle } from "lucide-react";

import { OrderActions } from "@/components/checkout/order-actions";
import { ResendTickets } from "@/components/checkout/resend-tickets";
import { EventsHeader } from "@/components/site/events-header";
import { formatNaira } from "@/lib/dashboard-data";
import { jakarta } from "@/lib/fonts";
import { validOrderToken } from "@/lib/order-token";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Your tickets | Convena", robots: { index: false, follow: false } };

type Params = Promise<{ reference: string }>;
type Search = Promise<{ k?: string }>;

type Ev = { slug: string; title: string; banner_url: string | null; venue_name: string | null; city: string | null; format: string; starts_at: string; ends_at: string | null; timezone: string };

/** A calendar file as a data link, so there is nothing to host or sign. */
function calendarHref(ev: Ev, place: string, url: string) {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  const start = new Date(ev.starts_at);
  const end = ev.ends_at ? new Date(ev.ends_at) : new Date(start.getTime() + 2 * 3600_000);
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Convena//Tickets//EN", "BEGIN:VEVENT", `UID:${stamp(start)}-${ev.slug}@convena`, `DTSTAMP:${stamp(start)}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, `SUMMARY:${esc(ev.title)}`, ...(place ? [`LOCATION:${esc(place)}`] : []), `DESCRIPTION:${esc(`Your tickets: ${url}`)}`, "END:VEVENT", "END:VCALENDAR"];
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join("\r\n"))}`;
}

async function Content({ params, searchParams }: { params: Params; searchParams: Search }) {
  await connection();
  const [{ reference }, { k }] = await Promise.all([params, searchParams]);
  if (!validOrderToken(reference, k)) notFound();

  const db = createAdminClient();
  const { data: order } = await db
    .from("orders")
    .select("id, reference, status, buyer_name, buyer_email, total_kobo, gateway, paid_at, tickets_emailed_at, events(slug, title, banner_url, venue_name, city, format, starts_at, ends_at, timezone), order_items(quantity, unit_price_kobo, ticket_types(name))")
    .eq("reference", reference)
    .maybeSingle();
  if (!order) notFound();
  const ev = (Array.isArray(order.events) ? order.events[0] : order.events) as Ev | null;
  if (!ev) notFound();

  const paid = ["paid", "partially_refunded"].includes(order.status);
  const dead = ["failed", "cancelled"].includes(order.status);
  const { data: tickets } = paid
    ? await db.from("tickets").select("id, code, status, holder_name, ticket_types(name)").eq("order_id", order.id).order("created_at")
    : { data: [] as { id: string; code: string; status: string; holder_name: string | null; ticket_types: { name: string } | { name: string }[] | null }[] };
  const list = tickets ?? [];

  const zone = (() => { try { new Intl.DateTimeFormat("en", { timeZone: ev.timezone }); return ev.timezone; } catch { return "Africa/Lagos"; } })();
  const fmt = (o: Intl.DateTimeFormatOptions, d: string, tz = zone) => new Intl.DateTimeFormat("en-US", { ...o, timeZone: tz }).format(new Date(d));
  const dateLabel = fmt({ weekday: "short", month: "short", day: "numeric", year: "numeric" }, ev.starts_at);
  const timeLabel = ev.ends_at ? `${fmt({ hour: "numeric", minute: "2-digit" }, ev.starts_at)} – ${fmt({ hour: "numeric", minute: "2-digit" }, ev.ends_at)}` : fmt({ hour: "numeric", minute: "2-digit" }, ev.starts_at);
  const place = ev.format === "online" ? "Online event" : [ev.venue_name, ev.city].filter(Boolean).join(", ");
  const items = (order.order_items ?? []) as { quantity: number; unit_price_kobo: number; ticket_types: { name: string } | { name: string }[] | null }[];
  const qrs = await Promise.all(list.map((t) => QRCode.toString(t.code, { type: "svg", margin: 1, width: 168, color: { dark: "#14122B", light: "#FFFFFF" } })));
  const firstName = order.buyer_name.split(" ")[0];

  if (!paid) {
    return (
      <div className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
        <div className="rounded-3xl bg-white/95 p-6 text-center shadow-[0_20px_60px_-30px_rgba(76,29,149,0.35)] ring-1 ring-[#EDE5FA] sm:p-10">
          {dead ? <XCircle className="mx-auto size-14 text-[#D92D20]" aria-hidden /> : <Clock className="mx-auto size-14 text-[#B7791F]" aria-hidden />}
          <h1 className="mt-4 text-3xl font-extrabold text-[#2A0A57]">{dead ? "Payment didn't go through" : "Confirming your payment"}</h1>
          <p className="mx-auto mt-2 max-w-md text-[#3A3852]">
            {dead
              ? "No money was taken for this order, or it will be returned by your bank. You can try again."
              : "We haven't received confirmation from your bank yet. Bank transfers and USSD can take a few minutes. This page doesn't update by itself."}
          </p>
          {!dead && (
            <Link href={`/checkout/verify?tx_ref=${encodeURIComponent(reference)}`} className="mt-5 inline-flex h-12 items-center gap-2 rounded-xl bg-[#4B0F93] px-6 font-bold text-white hover:bg-[#3E0C7B]">
              <RefreshCw className="size-4" aria-hidden /> Check payment status
            </Link>
          )}
          {dead && (
            <Link href={`/events/${ev.slug}/checkout`} className="mt-5 inline-flex h-12 items-center rounded-xl bg-[#4B0F93] px-6 font-bold text-white hover:bg-[#3E0C7B]">Try again</Link>
          )}
          <p className="mt-6 text-sm text-[#5B5B70]">Order <span className="font-bold text-[#14122B]">{order.reference}</span> · {formatNaira(Number(order.total_kobo) / 100)}</p>
        </div>
        <p className="mt-5 text-center"><Link href="/events" className="font-bold text-[#4B0F93] hover:underline">Browse more events</Link></p>
      </div>
    );
  }

  const row = "flex items-baseline justify-between gap-4 py-1.5";
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  const free = Number(order.total_kobo) === 0;
  const method = free || order.gateway === "free" ? "Free ticket" : "Online payment";

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-2 lg:gap-12">
        <section aria-labelledby="order-title" className="text-center print:hidden lg:pt-4">
          <Image src="/images/order-success.webp" alt="" width={900} height={672} priority className="mx-auto h-auto w-full max-w-[26rem]" />
          <h1 id="order-title" className="-mt-2 text-4xl font-extrabold tracking-tight text-[#14122B] sm:text-5xl">{free ? "You're registered!" : "Payment Successful!"}</h1>
          <p className="mx-auto mt-3 max-w-md text-lg text-[#3A3852]">
            Thanks, {firstName}. Your ticket order has been confirmed. You can view, download or share your {list.length === 1 ? "ticket" : "tickets"} below.
          </p>
          <div className="mt-6 text-left">
            <ResendTickets reference={reference} token={k as string} email={order.buyer_email} alreadySent={!!order.tickets_emailed_at} />
          </div>
          <div className="text-left">
            <OrderActions title={`My ticket for ${ev.title}`} text={`My ${list.length === 1 ? "ticket" : "tickets"} for ${ev.title}`} />
          </div>
        </section>

        <section aria-label="Order details" className="rounded-3xl bg-white p-5 shadow-[0_20px_60px_-30px_rgba(76,29,149,0.35)] ring-1 ring-[#EDE5FA] sm:p-8 print:hidden">
          <div className="flex items-center justify-between gap-3 border-b border-[#EFE8FA] pb-4">
            <h2 className="flex items-center gap-3 text-2xl font-extrabold text-[#14122B]"><ReceiptText className="size-7 text-[#4B0F93]" aria-hidden /> Order Details</h2>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#D3F2E2] px-3 py-1.5 text-sm font-bold text-[#0B7A3B]"><CheckCircle2 className="size-4" aria-hidden /> Confirmed</span>
          </div>
          <dl className="border-b border-[#EFE8FA] py-4 text-[#3A3852]">
            <div className={row}><dt>Order ID</dt><dd className="font-mono font-semibold text-[#14122B]">{order.reference}</dd></div>
            {order.paid_at && <div className={row}><dt>Payment Date</dt><dd className="text-right font-semibold text-[#14122B]">{fmt({ month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }, order.paid_at, "Africa/Lagos")}</dd></div>}
            <div className={row}><dt>Payment Method</dt><dd className="font-semibold text-[#14122B]">{method}</dd></div>
          </dl>

          <div className="flex gap-4 border-b border-[#EFE8FA] py-5">
            <div className="relative h-28 w-32 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-[#2A0A5E] to-[#8B2BE0] sm:h-32 sm:w-40">
              {ev.banner_url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={ev.banner_url} alt="" className="size-full object-cover" />}
            </div>
            <div className="min-w-0">
              <h3 className="text-xl font-extrabold leading-snug text-[#14122B]">{ev.title}</h3>
              <ul className="mt-2 space-y-1.5 text-sm text-[#3A3852]">
                <li className="flex items-center gap-2"><CalendarDays className="size-4 shrink-0 text-[#6A12B8]" aria-hidden />{dateLabel}</li>
                <li className="flex items-center gap-2"><Clock className="size-4 shrink-0 text-[#6A12B8]" aria-hidden />{timeLabel}</li>
                {place && <li className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-[#6A12B8]" aria-hidden />{place}</li>}
              </ul>
            </div>
          </div>

          <div className="py-5">
            <h3 className="text-xl font-extrabold text-[#14122B]">Ticket Summary</h3>
            <ul className="mt-3 divide-y divide-[#EFE8FA] text-[#14122B]">
              {items.map((it, i) => {
                const name = Array.isArray(it.ticket_types) ? it.ticket_types[0]?.name : it.ticket_types?.name;
                return (
                  <li key={i} className="flex items-baseline justify-between gap-4 py-2.5">
                    <span>{name} × {it.quantity}</span>
                    <span className="font-semibold">{Number(it.unit_price_kobo) === 0 ? "Free" : formatNaira((Number(it.unit_price_kobo) * it.quantity) / 100)}</span>
                  </li>
                );
              })}
            </ul>
            <div className="mt-2 flex items-center justify-between gap-4 rounded-xl bg-[#EADCFD] px-4 py-3.5 text-xl font-extrabold text-[#14122B]">
              <span>Total Paid</span>
              <span>{free ? "Free" : formatNaira(Number(order.total_kobo) / 100)}</span>
            </div>
          </div>

          <a
            href={calendarHref(ev, place, `${siteUrl}/orders/${reference}?k=${encodeURIComponent(k as string)}`)}
            download={`${ev.slug}.ics`}
            className="flex items-center gap-4 rounded-2xl bg-[#F6F1FD] p-4 outline-none transition-colors hover:bg-[#EFE6FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
          >
            <CalendarPlus className="size-9 shrink-0 text-[#4B0F93]" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block font-extrabold text-[#4B0F93]">Add to Calendar</span>
              <span className="block text-sm text-[#3A3852]">Save this event to your calendar so you don&rsquo;t miss it.</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-[#4B0F93]" aria-hidden />
          </a>
        </section>
      </div>

      {list.length > 0 && (
        <section id="tickets" aria-labelledby="tickets-title" className="mt-12 scroll-mt-24 print:mt-0">
          <h2 id="tickets-title" className="text-center text-3xl font-extrabold text-[#14122B] print:text-left">Your {list.length === 1 ? "ticket" : "tickets"}</h2>
          <p className="mx-auto mt-2 max-w-xl text-center text-[#3A3852] print:hidden">Show the QR code at the entrance. Each code works once.</p>
          <ul className="mt-6 grid gap-4 md:grid-cols-2 print:grid-cols-1">
            {list.map((t, i) => {
              const type = Array.isArray(t.ticket_types) ? t.ticket_types[0]?.name : t.ticket_types?.name;
              return (
                <li key={t.id} className="flex break-inside-avoid flex-col items-center gap-5 rounded-3xl bg-white p-6 ring-1 ring-[#EDE5FA] sm:flex-row sm:p-7">
                  <div role="img" aria-label={`QR code for ticket ${i + 1}`} className="size-[168px] shrink-0 overflow-hidden rounded-xl ring-1 ring-[#EDE5FA] [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: qrs[i] }} />
                  <div className="min-w-0 text-center sm:text-left">
                    <p className="text-sm font-bold tracking-wide text-[#6A12B8] uppercase">Ticket {i + 1} of {list.length}</p>
                    <p className="mt-1 text-xl font-extrabold text-[#14122B]">{type}</p>
                    <p className="text-[#3A3852]">{t.holder_name || order.buyer_name}</p>
                    <p className="mt-1 text-sm font-semibold text-[#14122B]">{ev.title}</p>
                    <p className="text-sm text-[#5B5B70]">{dateLabel}, {timeLabel}</p>
                    <p className="mt-2 font-mono text-sm break-all text-[#5B5B70]">{t.code}</p>
                    {t.status !== "valid" && <p className="mt-2 inline-block rounded-full bg-[#F1EAFE] px-3 py-1 text-sm font-bold text-[#4B0F93] capitalize">{t.status}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <p className="mt-8 text-center print:hidden"><Link href="/events" className="font-bold text-[#4B0F93] hover:underline">Browse more events</Link></p>
    </div>
  );
}

export default function OrderPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  return (
    <div className={`${jakarta.className} min-h-dvh bg-gradient-to-b from-[#FBF8FF] via-[#F3EBFE] to-[#EFE6FD]`}>
      <div className="print:hidden"><EventsHeader active="" /></div>
      <main className="pt-8 sm:pt-10">
        <Suspense fallback={<div className="mx-auto h-96 max-w-6xl animate-pulse rounded-3xl bg-white/60" aria-label="Loading your tickets" />}>
          <Content params={params} searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
