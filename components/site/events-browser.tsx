"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronDown, LayoutGrid, List, MapPin, Search, User } from "lucide-react";

import { categoryIcon, placeholderArt } from "@/components/site/event-art";
import { FavouriteButton } from "@/components/site/favourite-button";
import { jakarta } from "@/lib/fonts";
import type { PublicCategory, PublicEvent } from "@/lib/public-data";
import { cn } from "@/lib/utils";

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "soonest", label: "Date: soonest" },
  { value: "low", label: "Price: low to high" },
  { value: "high", label: "Price: high to low" },
] as const;
type Sort = (typeof SORTS)[number]["value"];

const VISIBLE_CHIPS = 8;
const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });
const dayFmt = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

function when(e: PublicEvent) {
  const d = dayFmt.format(new Date(`${e.date}T00:00:00Z`));
  return e.time ? `${d} · ${e.time}` : d;
}

function Price({ e }: { e: PublicEvent }) {
  if (e.priceFrom === null) return <span className="font-bold text-[#5B5B70]">Tickets soon</span>;
  if (e.priceFrom === 0) return <span className="text-lg font-extrabold text-[#14122B]">Free</span>;
  return (
    <span className="text-[#5B5B70]">
      From <span className="text-lg font-extrabold text-[#14122B]">{naira.format(e.priceFrom)}</span>
    </span>
  );
}

function Cover({ e, className }: { e: PublicEvent; className?: string }) {
  const { gradient, Icon } = placeholderArt(e);
  return (
    <div className={cn("relative overflow-hidden", className)}>
      {e.image ? (
        <Image src={e.image} alt="" fill unoptimized sizes="(min-width: 1024px) 25vw, (min-width: 640px) 46vw, 92vw" className="object-cover" />
      ) : (
        <div aria-hidden className="absolute inset-0 flex items-center justify-center" style={{ backgroundImage: gradient }}>
          <Icon className="size-16 text-white/25" strokeWidth={1.25} />
        </div>
      )}
      {e.category && <span className="absolute top-3 left-3 rounded-full bg-[#EADCFD]/95 px-3 py-1 text-xs font-bold text-[#3B1A8F]">{e.category}</span>}
      <span className="absolute top-3 right-3">
        <FavouriteButton title={e.title} />
      </span>
    </div>
  );
}

function GetTicket({ slug, title }: { slug: string; title: string }) {
  return (
    <span aria-hidden className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border-2 border-[#C9B3F5] bg-[#F6F1FF] px-4 text-sm font-bold text-[#4B0F93] transition-colors group-hover:bg-[#EADCFD]" data-slug={slug} data-title={title}>
      Get Ticket <ArrowRight className="size-4" />
    </span>
  );
}

function GridCard({ e }: { e: PublicEvent }) {
  return (
    <li className="group relative overflow-hidden rounded-2xl bg-white shadow-[0_10px_30px_-18px_rgba(76,29,149,0.4)] ring-1 ring-[#EFE8FB] transition-[box-shadow,transform] hover:shadow-[0_18px_40px_-18px_rgba(76,29,149,0.5)] motion-safe:hover:-translate-y-0.5">
      <Cover e={e} className="aspect-[16/9]" />
      <div className="p-4">
        <h3 className="text-lg leading-snug font-extrabold text-[#14122B]">
          <Link href={`/events/${e.slug}`} className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-[#6D28F2]">
            {e.title}
          </Link>
        </h3>
        <p className="mt-2 flex items-center gap-2 text-sm text-[#4A4862]">
          <CalendarDays className="size-4 shrink-0 text-[#6D28F2]" aria-hidden /> {when(e)}
        </p>
        <p className="mt-1.5 flex items-start gap-2 text-sm text-[#4A4862]">
          <MapPin className="mt-0.5 size-4 shrink-0 text-[#6D28F2]" aria-hidden /> <span>{[e.venue, e.city].filter(Boolean).join(", ") || "Venue to be announced"}</span>
        </p>
        <div className="mt-4 flex items-center justify-between gap-3">
          <Price e={e} />
          <GetTicket slug={e.slug} title={e.title} />
        </div>
      </div>
    </li>
  );
}

function ListCard({ e }: { e: PublicEvent }) {
  return (
    <li className="group relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_10px_30px_-18px_rgba(76,29,149,0.4)] ring-1 ring-[#EFE8FB] transition-shadow hover:shadow-[0_18px_40px_-18px_rgba(76,29,149,0.5)] sm:flex-row">
      <Cover e={e} className="aspect-[16/9] sm:aspect-auto sm:w-64 sm:shrink-0 lg:w-72" />
      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <h3 className="text-xl leading-snug font-extrabold text-[#14122B]">
          <Link href={`/events/${e.slug}`} className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-[#6D28F2]">
            {e.title}
          </Link>
        </h3>
        {e.summary && <p className="mt-1 line-clamp-2 text-sm text-[#5B5B70]">{e.summary}</p>}
        <p className="mt-3 flex items-center gap-2 text-sm text-[#4A4862]">
          <CalendarDays className="size-4 shrink-0 text-[#6D28F2]" aria-hidden /> {when(e)}
        </p>
        <p className="mt-1.5 flex items-start gap-2 text-sm text-[#4A4862]">
          <MapPin className="mt-0.5 size-4 shrink-0 text-[#6D28F2]" aria-hidden /> <span>{[e.venue, e.city].filter(Boolean).join(", ") || "Venue to be announced"}</span>
        </p>
        <p className="mt-1.5 flex items-center gap-2 text-sm text-[#4A4862]">
          <User className="size-4 shrink-0 text-[#6D28F2]" aria-hidden /> By {e.organiser}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <Price e={e} />
          <GetTicket slug={e.slug} title={e.title} />
        </div>
      </div>
    </li>
  );
}

export function EventsBrowser({ events, categories, initialCategory, initialQuery }: { events: PublicEvent[]; categories: PublicCategory[]; initialCategory: string; initialQuery: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [applied, setApplied] = useState(initialQuery);
  const [category, setCategory] = useState(categories.some((c) => c.slug === initialCategory) ? initialCategory : "all");
  const [sort, setSort] = useState<Sort>("newest");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [moreOpen, setMoreOpen] = useState(false);

  const shown = categories.slice(0, VISIBLE_CHIPS);
  const more = categories.slice(VISIBLE_CHIPS);
  const selectedName = categories.find((c) => c.slug === category)?.name;

  const list = useMemo(() => {
    const q = applied.trim().toLowerCase();
    const out = events.filter((e) => {
      if (selectedName && e.category !== selectedName) return false;
      if (q && !`${e.title} ${e.organiser} ${e.venue} ${e.city ?? ""} ${e.category ?? ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const price = (e: PublicEvent) => e.priceFrom ?? Number.POSITIVE_INFINITY;
    return out.sort((a, b) => {
      if (sort === "soonest") return a.startsAt.localeCompare(b.startsAt);
      if (sort === "low") return price(a) - price(b);
      if (sort === "high") return (b.priceFrom ?? -1) - (a.priceFrom ?? -1);
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [events, selectedName, applied, sort]);

  const chip = (active: boolean) =>
    cn(
      "inline-flex h-12 items-center gap-2.5 rounded-full px-5 text-[0.95rem] font-semibold whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2",
      active ? "bg-[#4B0F93] text-white shadow-[0_12px_24px_-12px_rgba(75,15,147,0.8)]" : "bg-white text-[#14122B] ring-1 ring-[#E9E0FA] hover:bg-[#F6F1FF]",
    );

  return (
    <div className={jakarta.className}>
      {/* Hero */}
      <section aria-labelledby="events-hero" className="relative isolate overflow-hidden bg-[#2A0A57]">
        <Image src="/images/events-hero.jpg" alt="" fill priority sizes="100vw" className="-z-10 object-cover object-[75%_40%]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#2A0A57_0%,rgba(42,10,87,0.92)_32%,rgba(42,10,87,0.35)_62%,rgba(42,10,87,0)_100%)]" />
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:py-16">
          <h1 id="events-hero" className="max-w-xl text-4xl leading-[1.05] font-extrabold tracking-tight text-white sm:text-5xl">
            Discover Amazing Events Near You
          </h1>
          <p className="mt-4 max-w-md text-lg text-white/90">Conferences, concerts, workshops, exhibitions and more — all in one place.</p>
          <form
            id="search"
            role="search"
            onSubmit={(ev) => {
              ev.preventDefault();
              setApplied(query);
            }}
            className="mt-7 flex max-w-2xl scroll-mt-28 items-center gap-2 rounded-full bg-white p-1.5 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.6)]"
          >
            <Search className="ml-4 size-5 shrink-0 text-[#14122B]" aria-hidden />
            <label htmlFor="events-search" className="sr-only">
              Search events, organizers or venues
            </label>
            <input id="events-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search for events, organizers or venues..." className="h-11 min-w-0 flex-1 bg-transparent px-1 text-base text-[#14122B] outline-none placeholder:text-[#6B6880]" />
            <button type="submit" className="h-11 shrink-0 rounded-full bg-[#4B0F93] px-6 font-bold text-white outline-none hover:bg-[#3E0C7B] focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 sm:px-8">
              Search
            </button>
          </form>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        {/* Categories */}
        <nav aria-label="Event categories">
          <ul className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-3 sm:-mx-8 sm:px-8 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
            <li className="shrink-0">
              <button type="button" aria-pressed={category === "all"} onClick={() => setCategory("all")} className={chip(category === "all")}>
                <LayoutGrid className="size-5" aria-hidden /> All Events
              </button>
            </li>
            {shown.map((c) => {
              const Icon = categoryIcon(c.name);
              return (
                <li key={c.slug} className="shrink-0">
                  <button type="button" aria-pressed={category === c.slug} onClick={() => setCategory(c.slug)} className={chip(category === c.slug)}>
                    <Icon className="size-5" aria-hidden /> {c.name}
                  </button>
                </li>
              );
            })}
            {more.length > 0 && (
              <li className="relative shrink-0">
                <button type="button" aria-expanded={moreOpen} onClick={() => setMoreOpen((v) => !v)} className={chip(more.some((c) => c.slug === category))}>
                  More <ChevronDown className="size-4" aria-hidden />
                </button>
                {moreOpen && (
                  <ul className="absolute right-0 z-20 mt-2 w-60 rounded-2xl bg-white p-2 shadow-xl ring-1 ring-[#E9E0FA]">
                    {more.map((c) => (
                      <li key={c.slug}>
                        <button
                          type="button"
                          onClick={() => {
                            setCategory(c.slug);
                            setMoreOpen(false);
                          }}
                          className="w-full rounded-xl px-4 py-2.5 text-left font-semibold text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                        >
                          {c.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )}
          </ul>
        </nav>

        {/* Heading and controls */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-3xl font-extrabold tracking-tight text-[#14122B]">Upcoming Events</h2>
          <div className="flex items-center gap-3">
            <label className="flex h-12 items-center gap-2 rounded-xl bg-white px-4 text-sm text-[#14122B] ring-1 ring-[#E9E0FA]">
              <span className="font-semibold">Sort by:</span>
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="cursor-pointer bg-transparent font-bold outline-none">
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <div role="group" aria-label="View" className="flex h-12 items-center gap-1 rounded-xl bg-white p-1 ring-1 ring-[#E9E0FA]">
              {(
                [
                  ["grid", LayoutGrid, "Grid view"],
                  ["list", List, "List view"],
                ] as const
              ).map(([v, Icon, label]) => (
                <button key={v} type="button" aria-pressed={view === v} aria-label={label} onClick={() => setView(v)} className={cn("grid h-10 w-11 place-items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2]", view === v ? "bg-[#4B0F93] text-white" : "text-[#4B0F93] hover:bg-[#F1EAFE]")}>
                  <Icon className="size-5" aria-hidden />
                </button>
              ))}
            </div>
          </div>
        </div>

        <p role="status" className="sr-only">
          {list.length} {list.length === 1 ? "event" : "events"} found
        </p>

        {list.length > 0 ? (
          <ul className={cn("mt-6 grid gap-6", view === "grid" ? "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "grid-cols-1")}>
            {list.map((e) => (view === "grid" ? <GridCard key={e.slug} e={e} /> : <ListCard key={e.slug} e={e} />))}
          </ul>
        ) : (
          <div className="mt-6 flex flex-col items-center rounded-3xl border border-dashed border-[#DCCFF5] bg-white px-6 py-16 text-center">
            <span aria-hidden className="grid size-14 place-items-center rounded-2xl bg-[#F1EAFE] text-[#6D28F2]">
              <CalendarDays className="size-7" />
            </span>
            <h3 className="mt-5 text-xl font-bold text-[#14122B]">{events.length === 0 ? "No upcoming events yet" : "No events match your search"}</h3>
            <p className="mt-2 max-w-md text-[#5B5B70]">
              {events.length === 0 ? "Events appear here as soon as organizers publish them." : "Try a different search or pick another category."}
            </p>
            {events.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setApplied("");
                  setCategory("all");
                }}
                className="mt-6 h-11 rounded-full border-2 border-[#4B0F93] px-6 font-bold text-[#4B0F93] outline-none hover:bg-[#F6F1FF] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
              >
                Clear filters
              </button>
            ) : (
              <Link href="/signup/organizer" className="mt-6 inline-flex h-11 items-center rounded-full bg-[#4B0F93] px-6 font-bold text-white outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2">
                Become an organizer
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
