import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CalendarDays, Clock, MapPin, Ticket, User, Video } from "lucide-react";

import { SiteFooter } from "@/components/site/site-footer";
import { EventsHeader } from "@/components/site/events-header";
import { RichText } from "@/components/dashboard/rich-text";
import { ShareEvent } from "@/components/share-event";
import { formatNaira } from "@/lib/dashboard-data";
import { jakarta } from "@/lib/fonts";
import { getPublicEvent } from "@/lib/public-event";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const e = await getPublicEvent(slug);
  if (!e) return { title: "Event not found | Convena", robots: { index: false } };
  const description = e.summary ?? `Get your ticket for ${e.title} on Convena.`;
  return {
    title: `${e.title} | Convena`,
    description,
    openGraph: { title: e.title, description, type: "website", images: e.image ? [e.image] : undefined },
    twitter: { card: e.image ? "summary_large_image" : "summary", title: e.title, description },
  };
}

function when(e: { startsAt: string; endsAt: string | null; timezone: string }) {
  const tz = e.timezone || "Africa/Lagos";
  const day = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: tz });
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: tz });
  const s = new Date(e.startsAt);
  const en = e.endsAt ? new Date(e.endsAt) : null;
  const sameDay = en && day.format(s) === day.format(en);
  return {
    date: en && !sameDay ? `${day.format(s)} – ${day.format(en)}` : day.format(s),
    time: en && sameDay ? `${time.format(s)} – ${time.format(en)}` : time.format(s),
  };
}

async function EventContent({ params }: { params: Params }) {
  const { slug } = await params;
  const e = await getPublicEvent(slug);
  if (!e) notFound();
  await connection();
  const w = when(e);
  const ended = e.status === "completed" || (e.endsAt ? new Date(e.endsAt) : new Date(e.startsAt)).getTime() < Date.now();
  const place = e.format === "online" ? "Online event" : [e.venue, e.city].filter(Boolean).join(", ");

  return (
    <>
    <EventsHeader active="Events" />
    <main className={`bg-[#F8F5FC] pb-16 ${jakarta.className}`}>

      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        <div className="relative aspect-[16/7] overflow-hidden rounded-2xl bg-gradient-to-br from-[#6A12B8] to-[#B01DC9]">
          {e.image ? <Image src={e.image} alt="" fill priority unoptimized sizes="100vw" className="object-cover" /> : <Ticket aria-hidden className="absolute top-1/2 left-1/2 size-24 -translate-x-1/2 -translate-y-1/2 text-white/25" strokeWidth={1.25} />}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="min-w-0 space-y-6">
            <section className="rounded-2xl border border-[#EDE5FA] bg-white p-5 sm:p-6">
              {e.category && <span className="inline-block rounded-full bg-[#F1EAFE] px-3 py-1 text-xs font-bold text-[#6A12B8]">{e.category}</span>}
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#14122B] sm:text-4xl">{e.title}</h1>
              <p className="mt-2 flex items-center gap-2 text-sm text-[#5B5B70]">
                <User className="size-4" aria-hidden /> Organised by <span className="font-semibold text-[#14122B]">{e.organiser}</span>
              </p>
              <ul className="mt-5 space-y-3 text-[#14122B]">
                <li className="flex items-start gap-3">
                  <CalendarDays className="mt-0.5 size-5 shrink-0 text-[#6A12B8]" aria-hidden /> {w.date}
                </li>
                <li className="flex items-start gap-3">
                  <Clock className="mt-0.5 size-5 shrink-0 text-[#6A12B8]" aria-hidden /> {w.time}
                </li>
                <li className="flex items-start gap-3">
                  {e.format === "online" ? <Video className="mt-0.5 size-5 shrink-0 text-[#6A12B8]" aria-hidden /> : <MapPin className="mt-0.5 size-5 shrink-0 text-[#6A12B8]" aria-hidden />}
                  <span>
                    {place || "Venue to be announced"}
                    {e.format === "hybrid" && <span className="text-[#5B5B70]"> · also online</span>}
                    {e.address && e.format !== "online" && <span className="block text-sm text-[#5B5B70]">{e.address}</span>}
                  </span>
                </li>
              </ul>
            </section>

            {e.description && (
              <section className="rounded-2xl border border-[#EDE5FA] bg-white p-5 sm:p-6">
                <h2 className="text-xl font-extrabold text-[#14122B]">About this event</h2>
                <RichText text={e.description} className="mt-3 space-y-3 text-[#3A3852]" />
              </section>
            )}
          </div>

          <aside className="space-y-6">
            <section id="tickets" aria-labelledby="tickets-title" className="rounded-2xl border border-[#EDE5FA] bg-white p-5 sm:p-6 lg:sticky lg:top-6">
              <h2 id="tickets-title" className="text-xl font-extrabold text-[#14122B]">
                Tickets
              </h2>
              {ended ? (
                <p className="mt-3 text-sm text-[#5B5B70]">This event has ended.</p>
              ) : e.tickets.length === 0 ? (
                <p className="mt-3 text-sm text-[#5B5B70]">Tickets aren&rsquo;t on sale yet. Check back soon.</p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {e.tickets.map((t) => (
                    <li key={t.id} className="rounded-xl border border-[#E4DAF6] p-4">
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-bold text-[#14122B]">{t.name}</p>
                        <p className="shrink-0 font-extrabold text-[#6A12B8]">{t.price === 0 ? "Free" : formatNaira(t.price)}</p>
                      </div>
                      {t.description && <p className="mt-1 text-sm text-[#5B5B70]">{t.description}</p>}
                    </li>
                  ))}
                </ul>
              )}
              {!ended && e.tickets.length > 0 && (
                <>
                  <Link href={`/events/${e.slug}/checkout`} className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#5A0FA0] to-[#7B1FD0] font-bold text-white outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2">
                    Get tickets
                  </Link>
                </>
              )}
            </section>

            <section aria-labelledby="share-title" className="rounded-2xl border border-[#EDE5FA] bg-white p-5 sm:p-6">
              <h2 id="share-title" className="text-xl font-extrabold text-[#14122B]">
                Share this event
              </h2>
              <ShareEvent slug={e.slug} title={e.title} className="mt-4" />
            </section>
          </aside>
        </div>
      </div>
    </main>
    <SiteFooter />
    </>
  );
}

export default function EventPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<div className={`min-h-screen bg-[#F8F5FC] ${jakarta.className}`} aria-busy="true" />}>
      <EventContent params={params} />
    </Suspense>
  );
}
