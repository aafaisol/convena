"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, CalendarDays, CircleCheck, Search, Sparkles, Users, UsersRound, Zap } from "lucide-react";

import { jakarta } from "@/lib/fonts";
import type { PublicOrganizer } from "@/lib/public-organizers";
import { cn } from "@/lib/utils";

const SORTS = [
  { value: "events", label: "Most Events" },
  { value: "attendees", label: "Most Attendees" },
  { value: "newest", label: "Newest" },
  { value: "name", label: "Name (A–Z)" },
] as const;
type Sort = (typeof SORTS)[number]["value"];

const FILTERS = [
  { value: "all", label: "All Organizers", Icon: UsersRound },
  { value: "verified", label: "Verified", Icon: CircleCheck },
  { value: "active", label: "Most Active", Icon: Zap },
  { value: "new", label: "New Organizers", Icon: Sparkles },
] as const;
type Filter = (typeof FILTERS)[number]["value"];

const NEW_DAYS = 90;
const TILE = ["#2B1060", "#0F3D33", "#5B1B7A", "#1B1740", "#6D1B9E", "#14122B"];
const num = (n: number) => n.toLocaleString("en-US");

function initials(name: string) {
  const w = name.trim().split(/\s+/);
  return ((w[0]?.[0] ?? "") + (w.length > 1 ? (w[w.length - 1][0] ?? "") : (w[0]?.[1] ?? ""))).toUpperCase();
}

function Logo({ o }: { o: PublicOrganizer }) {
  let h = 0;
  for (const ch of o.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <div className="relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-2xl text-3xl font-extrabold text-white sm:size-28" style={{ background: TILE[h % TILE.length] }}>
      {o.logo ? <Image src={o.logo} alt="" fill unoptimized sizes="112px" className="object-cover" /> : <span aria-hidden>{initials(o.name)}</span>}
    </div>
  );
}

function Card({ o }: { o: PublicOrganizer }) {
  const tags = o.categories.slice(0, 2);
  const blurb = o.description || `Organizing events${o.city ? ` in ${o.city}` : ""} on Convena.`;
  return (
    <li className="min-w-0 rounded-2xl bg-white p-4 shadow-[0_10px_30px_-18px_rgba(76,29,149,0.4)] ring-1 ring-[#EFE8FB] sm:p-5">
      <div className="flex gap-4">
        <Logo o={o} />
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-1.5 text-xl leading-tight font-extrabold text-[#14122B]">
            <span className="truncate">{o.name}</span>
            {o.verified && <BadgeCheck className="size-5 shrink-0 fill-[#6D28F2] text-white" aria-label="Verified organizer" />}
          </h3>
          {tags.length > 0 && <p className="mt-0.5 text-sm text-[#5B5B70]">{tags.join(" • ")}</p>}
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#3A3852]">{blurb}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-3 border-t border-[#F1EAFE] pt-4">
        <div className="flex items-center gap-2">
          <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
            <CalendarDays className="size-[18px]" />
          </span>
          <p className="leading-tight">
            <span className="block text-base font-extrabold text-[#14122B]">{num(o.events)}</span>
            <span className="block text-xs text-[#5B5B70]">{o.events === 1 ? "Event" : "Events"}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
            <Users className="size-[18px]" />
          </span>
          <p className="leading-tight">
            <span className="block text-base font-extrabold text-[#14122B]">{num(o.attendees)}</span>
            <span className="block text-xs text-[#5B5B70]">{o.attendees === 1 ? "Attendee" : "Attendees"}</span>
          </p>
        </div>
        <Link href={`/events?q=${encodeURIComponent(o.name)}`} aria-label={`View ${o.name}'s events`} className="ml-auto inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-[#C9B3F5] bg-[#F6F1FF] px-3.5 text-sm font-bold text-[#4B0F93] outline-none transition-colors hover:bg-[#EADCFD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
          View Profile <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </li>
  );
}

export function OrganizersBrowser({ organizers, now }: { organizers: PublicOrganizer[]; now: number }) {
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("events");

  const list = useMemo(() => {
    const q = applied.trim().toLowerCase();
    const cutoff = now - NEW_DAYS * 86_400_000;
    const out = organizers.filter((o) => {
      if (filter === "verified" && !o.verified) return false;
      if (filter === "new" && new Date(o.createdAt).getTime() < cutoff) return false;
      if (q && !`${o.name} ${o.description ?? ""} ${o.city ?? ""} ${o.categories.join(" ")}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return out.sort((a, b) => {
      if (sort === "attendees") return b.attendees - a.attendees || b.events - a.events;
      if (sort === "newest") return b.createdAt.localeCompare(a.createdAt);
      if (sort === "name") return a.name.localeCompare(b.name);
      return b.events - a.events || b.attendees - a.attendees;
    });
  }, [organizers, applied, filter, sort, now]);

  function pick(f: Filter) {
    setFilter(f);
    if (f === "active") setSort("events");
    if (f === "new") setSort("newest");
  }

  const chip = (active: boolean) =>
    cn(
      "inline-flex h-12 items-center gap-2.5 rounded-full px-5 text-[0.95rem] font-semibold whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2",
      active ? "bg-[#4B0F93] text-white shadow-[0_12px_24px_-12px_rgba(75,15,147,0.8)]" : "bg-white text-[#14122B] ring-1 ring-[#E9E0FA] hover:bg-[#F6F1FF]",
    );

  return (
    <div className={jakarta.className}>
      <section aria-labelledby="org-hero" className="relative isolate overflow-hidden bg-[#2A0A57]">
        <Image src="/images/organizers-hero.jpg" alt="" fill priority sizes="100vw" className="-z-10 object-cover object-[70%_35%]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#2A0A57_0%,rgba(42,10,87,0.92)_34%,rgba(42,10,87,0.4)_64%,rgba(42,10,87,0.05)_100%)]" />
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:py-16">
          <h1 id="org-hero" className="max-w-xl text-4xl leading-[1.05] font-extrabold tracking-tight text-white sm:text-5xl">
            Meet the Organizers Behind Amazing Events
          </h1>
          <p className="mt-4 max-w-md text-lg text-white/90">Discover event organizers, follow your favourites and stay updated on their upcoming events.</p>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              setApplied(query);
            }}
            className="mt-7 flex max-w-xl items-center gap-2 rounded-full bg-white p-1.5 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.6)]"
          >
            <Search className="ml-4 size-5 shrink-0 text-[#14122B]" aria-hidden />
            <label htmlFor="org-search" className="sr-only">
              Search organizers
            </label>
            <input id="org-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search organizers..." className="h-11 min-w-0 flex-1 bg-transparent px-1 text-base text-[#14122B] outline-none placeholder:text-[#6B6880]" />
            <button type="submit" className="h-11 shrink-0 rounded-full bg-[#4B0F93] px-6 font-bold text-white outline-none hover:bg-[#3E0C7B] focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 sm:px-8">
              Search
            </button>
          </form>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-4">
          <ul aria-label="Filter organizers" className="max-w-full min-w-0 -mx-5 flex gap-3 overflow-x-auto px-5 pb-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:overflow-visible lg:px-0 lg:pb-0">
            {FILTERS.map(({ value, label, Icon }) => (
              <li key={value} className="shrink-0">
                <button type="button" aria-pressed={filter === value} onClick={() => pick(value)} className={chip(filter === value)}>
                  <Icon className="size-5" aria-hidden /> {label}
                </button>
              </li>
            ))}
          </ul>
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
        </div>

        <p role="status" className="sr-only">
          {list.length} {list.length === 1 ? "organizer" : "organizers"} found
        </p>

        {list.length > 0 ? (
          <ul className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2 xl:grid-cols-3">
            {list.map((o) => (
              <Card key={o.id} o={o} />
            ))}
          </ul>
        ) : (
          <div className="mt-6 flex flex-col items-center rounded-3xl border border-dashed border-[#DCCFF5] bg-white px-6 py-16 text-center">
            <span aria-hidden className="grid size-14 place-items-center rounded-2xl bg-[#F1EAFE] text-[#6D28F2]">
              <UsersRound className="size-7" />
            </span>
            <h2 className="mt-5 text-xl font-bold text-[#14122B]">{organizers.length === 0 ? "No organizers yet" : "No organizers match"}</h2>
            <p className="mt-2 max-w-md text-[#5B5B70]">{organizers.length === 0 ? "Organizers appear here once they publish their first event." : "Try a different search or filter."}</p>
            {organizers.length === 0 ? (
              <Link href="/signup/organizer" className="mt-6 inline-flex h-11 items-center rounded-full bg-[#4B0F93] px-6 font-bold text-white outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2">
                Become an organizer
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setApplied("");
                  setFilter("all");
                }}
                className="mt-6 h-11 rounded-full border-2 border-[#4B0F93] px-6 font-bold text-[#4B0F93] outline-none hover:bg-[#F6F1FF] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
