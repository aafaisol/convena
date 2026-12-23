import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import QRCode from "qrcode";
import { CalendarDays, CheckCircle2, Clock, Lock, MapPin, RefreshCw, XCircle } from "lucide-react";

import { ResendTickets } from "@/components/checkout/resend-tickets";
import { formatNaira } from "@/lib/dashboard-data";
import { jakarta } from "@/lib/fonts";
import { validOrderToken } from "@/lib/order-token";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Your tickets | Convena", robots: { index: false, follow: false } };

type Params = Promise<{ reference: string }>;
type Search = Promise<{ k?: string }>;

async function Content({ params, searchParams }: { params: Params; searchParams: Search }) {
  await connection();
  const [{ reference }, { k }] = await Promise.all([params, searchParams]);
  if (!validOrderToken(reference, k)) notFound();

  const db = createAdminClient();
  const { data: order } = await db
    .from("orders")
    .select("id, reference, status, buyer_name, buyer_email, total_kobo, tickets_emailed_at, events(slug, title, banner_url, venue_name, city, format, starts_at, ends_at, timezone), order_items(quantity, unit_price_kobo, ticket_types(name))")
    .eq("reference", reference)
    .maybeSingle();
  if (!order) notFound();
  const ev = (Array.isArray(order.events) ? order.events[0] : order.events) as { slug: string; title: string; venue_name: string | null; city: string | null; format: string; starts_at: string; ends_at: string | null; timezone: string } | null;
  if (!ev) notFound();

  const paid = ["paid", "partially_refunded"].includes(order.status);
  const dead = ["failed", "cancelled"].includes(order.status);
  const { data: tickets } = paid
    ? await db.from("tickets").select("id, code, status, holder_name, ticket_types(name)").eq("order_id", order.id).order("created_at")
    : { data: [] as { id: string; code: string; status: string; holder_name: string | null; ticket_types: { name: string } | { name: string }[] | null }[] };

  const zone = (() => { try { new Intl.DateTimeFormat("en", { timeZone: ev.timezone }); return ev.timezone; } catch { return "Africa/Lagos"; } })();
  const when = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: zone }).format(new Date(ev.starts_at));
  const place = ev.format === "online" ? "Online event" : [ev.venue_name, ev.city].filter(Boolean).join(", ");
  const qrs = await Promise.all((tickets ?? []).map((t) => QRCode.toString(t.code, { type: "svg", margin: 1, width: 168, color: { dark: "#14122B", light: "#FFFFFF" } })));

  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
      <div className="rounded-3xl bg-white/95 p-6 text-center shadow-[0_20px_60px_-30px_rgba(76,29,149,0.35)] ring-1 ring-[#EDE5FA] sm:p-10">
        {paid ? <CheckCircle2 className="mx-auto size-14 text-[#2E9E5B]" aria-hidden /> : dead ? <XCircle className="mx-auto size-14 text-[#D92D20]" aria-hidden /> : <Clock className="mx-auto size-14 text-[#B7791F]" aria-hidden />}
        <h1 className="mt-4 text-3xl font-extrabold text-[#2A0A57]">{paid ? "You're going!" : dead ? "Payment didn't go through" : "Confirming your payment"}</h1>
        <p className="mx-auto mt-2 max-w-md text-[#3A3852]">
          {paid
            ? `Thanks, ${order.buyer_name.split(" ")[0]}. Your ${(tickets ?? []).length === 1 ? "ticket is" : "tickets are"} ready below. Keep this page: show the QR code at the entrance.`
            : dead
              ? "No money was taken for this order, or it will be returned by your bank. You can try again."
              : "We haven't received confirmation from your bank yet. Bank transfers and USSD can take a few minutes. This page doesn't update by itself."}
        </p>
        {!paid && !dead && (
          <Link href={`/checkout/verify?reference=${encodeURIComponent(reference)}`} className="mt-5 inline-flex h-12 items-center gap-2 rounded-xl bg-[#4B0F93] px-6 font-bold text-white hover:bg-[#3E0C7B]">
            <RefreshCw className="size-4" aria-hidden /> Check payment status
          </Link>
        )}
        {dead && (
          <Link href={`/events/${ev.slug}/checkout`} className="mt-5 inline-flex h-12 items-center rounded-xl bg-[#4B0F93] px-6 font-bold text-white hover:bg-[#3E0C7B]">Try again</Link>
        )}
        <p className="mt-6 text-sm text-[#5B5B70]">Order <span className="font-bold text-[#14122B]">{order.reference}</span> · {formatNaira(Number(order.total_kobo) / 100)}</p>
      </div>

      <div className="mt-5 rounded-3xl bg-white/95 p-6 ring-1 ring-[#EDE5FA] sm:p-8">
        <h2 className="text-xl font-extrabold text-[#14122B]">{ev.title}</h2>
        <ul className="mt-3 space-y-2 text-[#3A3852]">
          <li className="flex items-center gap-2"><CalendarDays className="size-4 text-[#6A12B8]" aria-hidden />{when}</li>
          {place && <li className="flex items-center gap-2"><MapPin className="size-4 text-[#6A12B8]" aria-hidden />{place}</li>}
        </ul>
      </div>

      {paid && (tickets ?? []).length > 0 && (
        <ul className="mt-5 space-y-4">
          {(tickets ?? []).map((t, i) => {
            const type = Array.isArray(t.ticket_types) ? t.ticket_types[0]?.name : t.ticket_types?.name;
            return (
              <li key={t.id} className="flex flex-col items-center gap-5 rounded-3xl bg-white p-6 ring-1 ring-[#EDE5FA] sm:flex-row sm:p-8">
                <div role="img" aria-label={`QR code for ticket ${i + 1}`} className="size-[168px] shrink-0 overflow-hidden rounded-xl ring-1 ring-[#EDE5FA] [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: qrs[i] }} />
                <div className="min-w-0 text-center sm:text-left">
                  <p className="text-sm font-bold tracking-wide text-[#6A12B8] uppercase">Ticket {i + 1} of {(tickets ?? []).length}</p>
                  <p className="mt-1 text-xl font-extrabold text-[#14122B]">{type}</p>
                  <p className="text-[#3A3852]">{t.holder_name || order.buyer_name}</p>
                  <p className="mt-2 font-mono text-sm break-all text-[#5B5B70]">{t.code}</p>
                  {t.status !== "valid" && <p className="mt-2 inline-block rounded-full bg-[#F1EAFE] px-3 py-1 text-sm font-bold text-[#4B0F93] capitalize">{t.status}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {paid && <ResendTickets reference={reference} token={k as string} email={order.buyer_email} alreadySent={!!order.tickets_emailed_at} />}
      <p className="mt-3 text-center"><Link href="/events" className="font-bold text-[#4B0F93] hover:underline">Browse more events</Link></p>
    </div>
  );
}

export default function OrderPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  return (
    <div className={`${jakarta.className} min-h-dvh bg-gradient-to-b from-[#F8F4FF] to-[#EFE6FD]`}>
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5 sm:px-6">
        <Link href="/" aria-label="Convena home"><Image src="/brand/convena-logo.png" alt="Convena" width={640} height={173} priority className="h-9 w-auto sm:h-11" /></Link>
        <span className="inline-flex items-center gap-2 font-bold text-[#14122B]"><Lock className="size-5 text-[#4B0F93]" aria-hidden />Secure</span>
      </header>
      <main>
        <Suspense fallback={<div className="mx-auto h-96 max-w-3xl animate-pulse rounded-3xl bg-white/60" aria-label="Loading your tickets" />}>
          <Content params={params} searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
