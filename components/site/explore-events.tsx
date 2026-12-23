import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  CalendarDays,
  ChevronDown,
  GraduationCap,
  Laptop,
  Layers,
  LayoutGrid,
  Leaf,
  MapPin,
  Music,
  Search,
  Ticket,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

import { categoryIcon, placeholderArt } from "@/components/site/event-art";
import { FavouriteButton } from "@/components/site/favourite-button";
import { Button } from "@/components/ui/button";
import { getCategories, getUpcomingEvents, type PublicEvent } from "@/lib/public-data";
import { jakarta } from "@/lib/fonts";
import { cn } from "@/lib/utils";

const timeframes = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "weekend", label: "This weekend" },
  { value: "month", label: "This month" },
];

const MONTHS = [
  "JAN", "FEB", "MAR", "APR", "MAY", "JUN",
  "JUL", "AUG", "SEP", "OCT", "NOV", "DEC",
];

function dateParts(iso: string) {
  const [, month, day] = iso.split("-").map(Number);
  return { month: MONTHS[month - 1], day: String(day).padStart(2, "0") };
}

const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

function formatPrice(amount: number | null) {
  if (amount === null) return "Tickets soon";
  return amount === 0 ? "Free" : `From ${naira.format(amount)}`;
}

const selectClass =
  "h-12 w-full appearance-none bg-transparent pr-8 pl-11 text-base text-[#14122B] focus-visible:outline-none";

function EventCard({ event }: { event: PublicEvent }) {
  const { month, day } = dateParts(event.date);
  const { gradient, Icon } = placeholderArt(event);

  return (
    <li className="group relative overflow-hidden rounded-2xl bg-white shadow-[0_10px_30px_-18px_rgba(76,29,149,0.4)] ring-1 ring-[#EFE8FB] transition-[box-shadow,transform] motion-safe:hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-18px_rgba(76,29,149,0.5)]">
      <div className="relative aspect-[16/7] overflow-hidden">
        {event.image ? (
          <Image
            src={event.image}
            alt=""
            fill
            unoptimized
            sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 92vw"
            className="object-cover"
          />
        ) : (
          <div
            aria-hidden
            className="absolute inset-0 flex items-center justify-center"
            style={{ backgroundImage: gradient }}
          >
            <Icon className="size-20 text-white/20" strokeWidth={1.25} />
          </div>
        )}
        {event.category && (
          <span className="absolute top-3 left-3 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#14122B]">
            {event.category}
          </span>
        )}
        <div className="absolute top-3 right-3">
          <FavouriteButton title={event.title} />
        </div>
      </div>

      <div className="flex gap-4 p-4">
        <div className="flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-[#F4EFFD] leading-none">
          <span className="text-xs font-bold tracking-wide text-[#3B1A8F]">
            {month}
          </span>
          <span className="mt-1 text-2xl font-extrabold text-[#14122B]">
            {day}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="text-lg leading-snug font-bold text-[#14122B]">
            <Link
              href={`/events/${event.slug}`}
              className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-[#6D28F2]"
            >
              {event.title}
            </Link>
          </h3>
          {event.summary && (
            <p className="line-clamp-1 text-sm text-[#5B5B70]">{event.summary}</p>
          )}
          <p className="mt-1 flex items-start gap-1.5 text-sm text-[#5B5B70]">
            <MapPin
              className="mt-0.5 size-4 shrink-0 text-[#E0319D]"
              aria-hidden
            />
            <span>
              {[event.venue, event.city].filter(Boolean).join(", ")}
            </span>
          </p>
          <div className="mt-3 flex items-center justify-between gap-3 text-sm">
            <span className="font-bold text-[#14122B]">
              {formatPrice(event.priceFrom)}
            </span>
            <span className="flex items-center gap-1.5 text-[#5B5B70]">
              <User className="size-4 text-[#6D28F2]" aria-hidden />
              By {event.organiser}
            </span>
          </div>
        </div>
      </div>
    </li>
  );
}

export async function ExploreEvents() {
  const [{ events, cities, hasOnline }, dbCategories] = await Promise.all([getUpcomingEvents(6), getCategories()]);
  const locations = [
    ...cities.map((c) => ({ value: c.toLowerCase().replace(/\s+/g, "-"), label: c })),
    ...(hasOnline ? [{ value: "online", label: "Online" }] : []),
  ];
  const categories = [
    { label: "All Events", href: "/events", Icon: LayoutGrid },
    ...dbCategories.map((c) => ({ label: c.name, href: `/events?category=${c.slug}`, Icon: categoryIcon(c.name) })),
  ];

  return (
    <section
      id="explore"
      aria-labelledby="explore-heading"
      className={cn(
        jakarta.className,
        "relative isolate overflow-hidden bg-[#FDFBFF]",
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-28 -right-24 -z-10 h-96 w-[32rem] rounded-full bg-[radial-gradient(closest-side,#F1E8FF,rgba(241,232,255,0))]"
      />

      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
        {/* Heading */}
        <p className="inline-flex items-center gap-2 rounded-full bg-[#F1EAFE] px-4 py-2 text-sm font-semibold text-[#3B1A8F]">
          <CalendarDays className="size-4 text-[#6D28F2]" aria-hidden />
          Explore Events
        </p>
        <h2
          id="explore-heading"
          className="mt-5 text-4xl leading-[1.08] font-extrabold tracking-[-0.03em] text-[#14122B] sm:text-5xl"
        >
          Find your next{" "}
          <span className="bg-[linear-gradient(90deg,#6D28F2,#B01DC9)] bg-clip-text text-transparent">
            favourite experience.
          </span>
        </h2>
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-[#5B5B70]">
          There&apos;s always something happening. Explore events, meet new
          people and discover experiences worth remembering.
        </p>

        {/* Search */}
        <form
          action="/events"
          method="get"
          role="search"
          className="mt-9 flex flex-col gap-1 rounded-3xl bg-white p-2 shadow-[0_14px_36px_-20px_rgba(76,29,149,0.45)] ring-1 ring-[#EAE1FA] lg:flex-row lg:items-center lg:gap-2 lg:rounded-full"
        >
          <div className="relative flex-1">
            <label htmlFor="events-q" className="sr-only">
              What event are you looking for?
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-[#6D28F2]"
              aria-hidden
            />
            <input
              id="events-q"
              name="q"
              type="search"
              placeholder="What event are you looking for?"
              className="h-12 w-full rounded-full bg-transparent pr-4 pl-14 text-base text-[#14122B] placeholder:text-[#6B6B80] focus-visible:outline-none"
            />
          </div>

          {locations.length > 0 && (
          <div className="relative border-t border-[#EEE8FA] lg:w-64 lg:border-t-0 lg:border-l">
            <label htmlFor="events-location" className="sr-only">
              Where?
            </label>
            <MapPin
              className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#6D28F2]"
              aria-hidden
            />
            <select
              id="events-location"
              name="location"
              defaultValue=""
              className={selectClass}
            >
              <option value="">Where?</option>
              {locations.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-[#5B5B70]"
              aria-hidden
            />
          </div>

          )}

          <div className="relative border-t border-[#EEE8FA] lg:w-64 lg:border-t-0 lg:border-l">
            <label htmlFor="events-when" className="sr-only">
              When?
            </label>
            <CalendarDays
              className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#6D28F2]"
              aria-hidden
            />
            <select
              id="events-when"
              name="when"
              defaultValue=""
              className={selectClass}
            >
              <option value="">When?</option>
              {timeframes.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-[#5B5B70]"
              aria-hidden
            />
          </div>

          <Button
            type="submit"
            className="mt-1 h-12 rounded-full bg-[linear-gradient(90deg,#6D28F2,#8B2FE8)] px-8 text-base font-semibold text-white shadow-[0_12px_26px_-12px_rgba(109,40,242,0.7)] hover:opacity-95 lg:mt-0"
          >
            Search Events
            <ArrowRight className="size-5" aria-hidden />
          </Button>
        </form>

        {/* Categories */}
        <nav aria-label="Event categories" className="mt-8">
          <ul className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-3 sm:-mx-8 sm:px-8 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
            {categories.map(({ label, href, Icon }, i) => (
              <li key={label} className="shrink-0">
                <Link
                  href={href}
                  aria-current={i === 0 ? "page" : undefined}
                  className={cn(
                    "inline-flex h-12 items-center gap-2.5 rounded-full px-5 text-[0.95rem] font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 focus-visible:outline-none",
                    i === 0
                      ? "bg-[#6D28F2] text-white shadow-[0_12px_24px_-12px_rgba(109,40,242,0.8)]"
                      : "bg-white text-[#14122B] ring-1 ring-[#E9E0FA] hover:bg-[#F6F1FF]",
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Event grid */}
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.slug} event={event} />
          ))}
        </ul>
        {events.length === 0 && (
          <div className="mt-8 flex flex-col items-center rounded-3xl border border-dashed border-[#DCCFF5] bg-white px-6 py-14 text-center">
            <span aria-hidden className="grid size-14 place-items-center rounded-2xl bg-[#F1EAFE] text-[#6D28F2]">
              <CalendarDays className="size-7" />
            </span>
            <h3 className="mt-5 text-xl font-bold text-[#14122B]">No upcoming events yet</h3>
            <p className="mt-2 max-w-md text-[#5B5B70]">
              Events appear here as soon as organizers publish them. Hosting something? Create your organizer account and be the first.
            </p>
            <Button asChild className="mt-6 h-11 rounded-full bg-[linear-gradient(90deg,#6D28F2,#8B2FE8)] px-6 font-semibold text-white">
              <Link href="/signup/organizer">Become an organizer</Link>
            </Button>
          </div>
        )}

        {events.length > 0 && (
        <div className="mt-12 flex justify-center">
          <Button
            asChild
            variant="outline"
            className="h-14 rounded-full border-2 border-[#6D28F2] bg-white px-9 text-lg font-bold text-[#6D28F2] hover:bg-[#F6F1FF] hover:text-[#5A1FD6]"
          >
            <Link href="/events">
              Explore All Events
              <ArrowRight className="size-5" aria-hidden />
            </Link>
          </Button>
        </div>
        )}
      </div>
    </section>
  );
}
