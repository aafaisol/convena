import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import {
  ArrowRight,
  CalendarDays,
  MapPin,
  Sparkles,
  Ticket,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { getPublicStats, getUpcomingEvents } from "@/lib/public-data";
import { jakarta } from "@/lib/fonts";
import { cn } from "@/lib/utils";

const pillars = [
  { label: "Discover.", Icon: CalendarDays },
  { label: "Connect.", Icon: Users },
  { label: "Experience.", Icon: Sparkles },
];

const chipClass =
  "rounded-2xl bg-white/95 shadow-[0_14px_34px_-14px_rgba(76,29,149,0.38)] ring-1 ring-[#EFE7FF] backdrop-blur";

const compact = new Intl.NumberFormat("en-NG", { notation: "compact", maximumFractionDigits: 1 });
const shortDate = new Intl.DateTimeFormat("en-NG", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export async function Hero() {
  const [stats, upcoming] = await Promise.all([getPublicStats(), getUpcomingEvents(1)]);
  const next = upcoming.events[0];
  const featuredEvent = next ? { date: shortDate.format(new Date(`${next.date}T00:00:00Z`)), title: next.title } : null;
  const eventLocation = next?.city ? `${next.city}, Nigeria` : null;
  const attendeeCount = stats.tickets > 0 ? compact.format(stats.tickets) : null;

  // Decorative QR rendered on the server as inline SVG (no client JS).
  const qrSvg = await QRCode.toString("CONVENA-DEMO-TICKET", {
    type: "svg",
    margin: 0,
    errorCorrectionLevel: "M",
    color: { dark: "#14122B", light: "#0000" },
  });

  return (
    <section
      className={cn(
        jakarta.className,
        "relative isolate overflow-hidden bg-[#FDFBFF]",
      )}
    >
      {/* Background washes */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -bottom-[38%] -left-[22%] h-[85%] w-[72%] rounded-full bg-[radial-gradient(closest-side,#F1E8FF,rgba(241,232,255,0))]" />
        <div className="absolute -right-[12%] -bottom-[30%] h-[60%] w-[46%] rounded-full bg-[radial-gradient(closest-side,#FFE9DC,rgba(255,233,220,0))]" />
      </div>

      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pt-12 pb-20 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-8 lg:pt-16 lg:pb-28">
        {/* Copy */}
        <div className="max-w-[42rem]">
          <p className="inline-flex items-center gap-2 rounded-full bg-[#F1EAFE] px-4 py-2.5 text-sm font-semibold text-[#3B1A8F]">
            <Ticket className="size-4 text-[#6D28F2]" aria-hidden />
            Event Management &amp; Ticketing Platform
          </p>

          <h1 className="mt-8 text-[2.6rem] leading-[1.06] font-extrabold tracking-[-0.03em] text-[#14122B] sm:text-6xl lg:text-[4.1rem]">
            Good things happen
            <br className="hidden sm:block" /> when we{" "}
            <span className="bg-[linear-gradient(90deg,#7B2FF7_0%,#E0319D_55%,#FF8A3D_100%)] bg-clip-text text-transparent">
              come together.
            </span>
          </h1>

          <p className="mt-7 max-w-[34rem] text-lg leading-relaxed text-[#5B5B70] sm:text-xl">
            Discover experiences worth showing up for. From conferences and
            concerts to workshops and celebrations, find your next event or
            create one of your own with Convena.
          </p>

          <div className="mt-10 flex flex-wrap gap-4">
            <Button
              asChild
              size="lg"
              className="h-14 rounded-2xl bg-[#6D28F2] px-8 text-lg font-semibold text-white shadow-[0_14px_30px_-12px_rgba(109,40,242,0.7)] hover:bg-[#5A1FD6]"
            >
              <Link href="/events">
                Explore Events
                <ArrowRight className="size-5" aria-hidden />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-14 rounded-2xl border-[#D9CCFA] bg-white/70 px-8 text-lg font-semibold text-[#14122B] hover:border-[#C4B0F8] hover:bg-[#F6F1FF]"
            >
              <Link href="/events/new">Create an Event</Link>
            </Button>
          </div>

          <ul className="mt-10 flex flex-wrap items-center gap-y-3 text-base text-[#5B5B70]">
            {pillars.map(({ label, Icon }, i) => (
              <li
                key={label}
                className={cn(
                  "flex items-center gap-2.5 pr-5",
                  i > 0 && "border-l border-[#E6DEFA] pl-5",
                )}
              >
                <Icon className="size-5 text-[#6D28F2]" aria-hidden />
                {label}
              </li>
            ))}
          </ul>
        </div>

        {/* Visual */}
        <div className="relative mx-auto w-full max-w-[760px] pb-10 sm:pb-14">
          <Image
            src="/images/hero-collage.png"
            alt="Attendees at a conference, a concert, a workshop and a networking session in Lagos"
            width={1487}
            height={1002}
            priority
            sizes="(min-width: 1024px) 46vw, 92vw"
            className="h-auto w-full select-none"
          />

          {/* Attendees */}
          {attendeeCount && (
          <div
            className={cn(
              chipClass,
              "absolute -top-2 right-0 flex items-center gap-3 px-4 py-3 sm:-top-4 sm:-right-2 sm:px-5",
            )}
          >
            <Users className="size-7 fill-[#6D28F2] text-[#6D28F2]" aria-hidden />
            <div className="leading-tight">
              <p className="text-base font-bold text-[#14122B] sm:text-lg">
                {attendeeCount}
              </p>
              <p className="text-xs text-[#5B5B70] sm:text-sm">Attendees</p>
            </div>
          </div>

          
          )}

          {/* Featured event */}
          {featuredEvent && (
          <div
            className={cn(
              chipClass,
              "absolute top-[30%] -left-1 px-4 py-3 sm:-left-4 sm:px-5",
            )}
          >
            <p className="flex items-center gap-2 text-xs text-[#6B6B80] sm:text-sm">
              <CalendarDays className="size-4 text-[#6D28F2]" aria-hidden />
              {featuredEvent.date}
            </p>
            <p className="mt-0.5 text-sm font-bold text-[#14122B] sm:text-lg">
              {featuredEvent.title}
            </p>
          </div>

          
          )}

          {/* Location */}
          {eventLocation && (
          <div
            className={cn(
              chipClass,
              "absolute right-1 bottom-[20%] flex items-center gap-2 px-4 py-3 sm:bottom-[24%]",
            )}
          >
            <MapPin className="size-5 fill-[#6D28F2] text-[#6D28F2]" aria-hidden />
            <p className="text-sm font-bold text-[#14122B] sm:text-base">
              {eventLocation}
            </p>
          </div>

          
          )}

          {/* Ticket */}
          <div
            aria-hidden
            className="absolute bottom-0 left-[20%] w-[56%] -rotate-[8deg] rounded-[22px] bg-[linear-gradient(135deg,#6D28F2,#8B3DFF_60%,#A855F7)] p-[3px] shadow-[0_22px_44px_-16px_rgba(109,40,242,0.65)] sm:w-[46%]"
          >
            <div className="relative flex items-center rounded-[19px] bg-white">
              <div className="flex flex-1 items-center gap-2 py-3 pr-2 pl-3 sm:gap-3 sm:py-4 sm:pl-5">
                <Image
                  src="/brand/convena-mark.png"
                  alt=""
                  width={297}
                  height={315}
                  className="size-8 shrink-0 sm:size-11"
                />
                <span className="text-xs font-bold text-[#14122B] sm:text-base">
                  Event Ticket
                </span>
              </div>
              {/* perforation */}
              <div className="relative h-full self-stretch border-l-2 border-dashed border-[#E3D8FB]">
                <span className="absolute -top-[11px] -left-[9px] size-4 rounded-full bg-[#FBF8FF]" />
                <span className="absolute -bottom-[11px] -left-[9px] size-4 rounded-full bg-[#FBF8FF]" />
              </div>
              <div
                className="size-10 shrink-0 m-2 sm:size-14 sm:m-3 [&>svg]:h-full [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
            </div>
          </div>

          {/* Spark marks */}
          <svg
            aria-hidden
            viewBox="0 0 36 36"
            className="absolute bottom-[3%] left-[2%] hidden h-9 w-9 text-[#FF8A3D] sm:block"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          >
            <path d="M3 8 L14 14" />
            <path d="M2 20 L15 24" />
            <path d="M13 32 L21 27" />
          </svg>
        </div>
      </div>
    </section>
  );
}
