import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Music,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { jakarta } from "@/lib/fonts";
import { cn } from "@/lib/utils";

const tiles: {
  key: string;
  label: string;
  Icon: LucideIcon;
  image: string;
  alt: string;
  width: number;
  height: number;
  /** Placement on wide screens, relative to the content area. */
  place: string;
}[] = [
  {
    key: "tech",
    label: "Tech Events",
    Icon: CalendarDays,
    image: "/images/cta/tech.webp",
    alt: "A smiling attendee wearing a lanyard at a tech event",
    width: 560,
    height: 417,
    place: "top-[2%] left-[1%] w-[17%]",
  },
  {
    key: "workshops",
    label: "Workshops",
    Icon: Users,
    image: "/images/cta/workshops.webp",
    alt: "A speaker holding a microphone at a workshop",
    width: 560,
    height: 411,
    place: "top-[50%] left-[1%] w-[17%]",
  },
  {
    key: "concerts",
    label: "Concerts",
    Icon: Music,
    image: "/images/cta/concerts.webp",
    alt: "A woman in sunglasses laughing in the crowd at a concert",
    width: 560,
    height: 426,
    place: "top-[1%] right-[1%] w-[17%]",
  },
  {
    key: "sports",
    label: "Sports",
    Icon: Trophy,
    image: "/images/cta/sports.webp",
    alt: "A football player in a purple number 10 shirt on the pitch",
    width: 560,
    height: 369,
    place: "top-[48%] right-[2%] w-[16%]",
  },
];

function TileLabel({
  label,
  Icon,
  className,
}: {
  label: string;
  Icon: LucideIcon;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "absolute flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-sm font-semibold text-[#14122B] shadow-[0_12px_26px_-12px_rgba(76,29,149,0.5)] ring-1 ring-[#EFE7FF]",
        className,
      )}
    >
      <Icon className="size-4 text-[#6D28F2]" aria-hidden />
      {label}
    </span>
  );
}

export function CtaSection() {
  return (
    <section
      aria-labelledby="cta-heading"
      className={cn(jakarta.className, "relative isolate bg-[#F8EDFD]")}
    >
      <Image
        src="/images/cta/cta-top.jpg"
        alt=""
        fill
        sizes="100vw"
        className="-z-10 object-cover"
        aria-hidden
      />

      <div className="relative mx-auto max-w-[1600px] px-5 pt-14 sm:px-8 min-[1400px]:min-h-[580px] min-[1400px]:pt-16">
        {/* Photo tiles, wide screens */}
        <div className="hidden min-[1400px]:block">
          {tiles.map((t) => (
            <div key={t.key} className={cn("absolute", t.place)}>
              <Image
                src={t.image}
                alt={t.alt}
                width={t.width}
                height={t.height}
                sizes="20vw"
                className="h-auto w-full select-none"
              />
              <TileLabel
                label={t.label}
                Icon={t.Icon}
                className="right-[4%] -bottom-4"
              />
            </div>
          ))}
        </div>

        {/* Copy */}
        <div className="mx-auto flex max-w-[58rem] flex-col items-center text-center">
          <Image
            src="/brand/convena-logo.png"
            alt="Convena"
            width={640}
            height={173}
            className="h-11 w-auto sm:h-14"
          />

          <h2
            id="cta-heading"
            className="mt-10 text-4xl leading-[1.1] font-extrabold tracking-[-0.03em] text-[#14122B] sm:text-5xl lg:text-6xl"
          >
            Ready to create, discover{" "}
            <br className="hidden lg:block" />
            and experience{" "}
            <span className="bg-[linear-gradient(90deg,#6D28F2,#B01DC9_55%,#F0524D)] bg-clip-text text-transparent">
              amazing events?
            </span>
          </h2>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#2B2946] sm:text-xl">
            Join Convena today and be part of a growing community that brings
            people, ideas and experiences together.
          </p>

          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <Button
              asChild
              className="h-14 rounded-full bg-[linear-gradient(90deg,#6D28F2,#8B2FE8)] px-9 text-lg font-bold text-white shadow-[0_16px_34px_-14px_rgba(109,40,242,0.75)] hover:opacity-95"
            >
              <Link href="/events/new">
                Create an Event
                <ArrowRight className="size-5" aria-hidden />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="h-14 rounded-full border-2 border-[#6D28F2] bg-white/70 px-9 text-lg font-bold text-[#6D28F2] hover:bg-[#F6F1FF] hover:text-[#5A1FD6]"
            >
              <Link href="/events">Explore Events</Link>
            </Button>
          </div>
        </div>

        {/* Photo tiles, smaller screens */}
        <ul className="mx-auto mt-12 grid max-w-xl grid-cols-2 gap-x-4 gap-y-8 min-[1400px]:hidden">
          {tiles.map((t) => (
            <li key={t.key} className="relative">
              <Image
                src={t.image}
                alt={t.alt}
                width={t.width}
                height={t.height}
                sizes="(min-width: 576px) 280px, 46vw"
                className="h-auto w-full select-none"
              />
              <TileLabel
                label={t.label}
                Icon={t.Icon}
                className="right-[4%] -bottom-4 px-3 py-1.5 text-xs sm:text-sm"
              />
            </li>
          ))}
        </ul>
      </div>

      {/* Wave divider into the footer */}
      <Image
        src="/images/cta/cta-waves.webp"
        alt=""
        width={1774}
        height={340}
        sizes="100vw"
        aria-hidden
        className="relative mt-12 -mb-px block h-24 w-full object-cover sm:h-auto min-[1400px]:mt-0"
      />
    </section>
  );
}
