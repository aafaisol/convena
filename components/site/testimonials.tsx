import {
  CalendarDays,
  MapPin,
  Ticket,
  Users,
  type LucideIcon,
} from "lucide-react";

import { getPublicStats } from "@/lib/public-data";
import { jakarta } from "@/lib/fonts";
import { cn } from "@/lib/utils";

const numberFormat = new Intl.NumberFormat("en-NG");

export async function Testimonials() {
  const stats = await getPublicStats();
  const items: { value: string; label: string; Icon: LucideIcon }[] = [
    { value: numberFormat.format(stats.users), label: "Members", Icon: Users },
    { value: numberFormat.format(stats.events), label: "Events Hosted", Icon: CalendarDays },
    { value: numberFormat.format(stats.tickets), label: "Tickets Booked", Icon: Ticket },
    { value: numberFormat.format(stats.cities), label: "Cities Covered", Icon: MapPin },
  ];
  const hasActivity = stats.events > 0 || stats.tickets > 0;

  return (
    <section
      id="community"
      aria-labelledby="community-heading"
      className={cn(
        jakarta.className,
        "relative isolate scroll-mt-24 overflow-hidden bg-[#FCFAFE]",
      )}
    >
      {/* Bottom waves */}
      <svg
        aria-hidden
        viewBox="0 0 1440 140"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-28 w-full sm:h-36"
      >
        <path
          d="M0 60 C 180 20, 340 20, 520 60 S 860 100, 1040 60 S 1320 10, 1440 50 L1440 140 L0 140 Z"
          fill="#F1E8FD"
        />
        <path
          d="M0 110 C 160 90, 300 100, 440 120 S 700 140, 760 140 L0 140 Z"
          fill="#C9A2F5"
        />
        <path
          d="M1440 80 C 1360 90, 1300 110, 1240 140 L1440 140 Z"
          fill="#D8BBF8"
        />
      </svg>

      <div className="mx-auto max-w-7xl px-5 pt-16 pb-32 sm:px-8 lg:pt-24 lg:pb-40">
        {/* Heading */}
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <p className="inline-flex items-center gap-2 rounded-full bg-[#F1EAFE] px-5 py-2.5 text-sm font-semibold text-[#3B1A8F]">
            <Users className="size-4 text-[#6D28F2]" aria-hidden />
            Our community
          </p>
          <h2
            id="community-heading"
            className="mt-6 text-4xl leading-[1.08] font-extrabold tracking-[-0.03em] text-[#14122B] sm:text-5xl lg:text-6xl"
          >
            Convena,{" "}
            <span className="bg-[linear-gradient(90deg,#5B21B6,#B01DC9_55%,#F0524D)] bg-clip-text text-transparent">
              by the numbers
            </span>
          </h2>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[#3D3B55] sm:text-xl">
            {hasActivity
              ? "Live figures from events hosted and tickets booked on Convena."
              : "We're just getting started. Host one of the first events on Convena and watch this grow."}
          </p>
        </div>

        {/* Stats */}
        <dl className="mt-16 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4 lg:gap-0">
          {items.map(({ value, label, Icon }, i) => (
            <div
              key={label}
              className={cn(
                "flex items-center justify-center gap-4 lg:px-6",
                i > 0 && "lg:border-l lg:border-[#E6DDF5]",
              )}
            >
              <Icon
                className="size-10 shrink-0 text-[#8B2FC9] sm:size-11"
                strokeWidth={1.5}
                aria-hidden
              />
              <div className="flex flex-col-reverse">
                <dt className="text-base text-[#3D3B55] sm:text-lg">{label}</dt>
                <dd className="text-3xl font-extrabold tracking-tight text-[#14122B] sm:text-4xl">
                  {value}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
