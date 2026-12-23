import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CalendarPlus,
  Ticket,
  Users,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { jakarta } from "@/lib/fonts";
import { cn } from "@/lib/utils";

const features: {
  title: string;
  body: string;
  Icon: LucideIcon;
  tile: string;
}[] = [
  {
    title: "Create beautiful event pages",
    body: "Publish professional event pages that showcase your event and attract attendees.",
    Icon: CalendarPlus,
    tile: "linear-gradient(135deg,#6D28F2,#9B3DF0)",
  },
  {
    title: "Sell tickets with ease",
    body: "Create multiple ticket categories, set prices and manage registrations.",
    Icon: Ticket,
    tile: "linear-gradient(135deg,#7B2FF7,#C026D3)",
  },
  {
    title: "Manage your attendees",
    body: "Keep your attendee information organized and accessible.",
    Icon: Users,
    tile: "linear-gradient(135deg,#F97316,#FB5C8A)",
  },
  {
    title: "Track your performance",
    body: "Monitor ticket sales, registrations and attendance from one dashboard.",
    Icon: BarChart3,
    tile: "linear-gradient(135deg,#6D28F2,#A234E8)",
  },
];

export function ForOrganizers() {
  return (
    <section
      id="for-organizers"
      aria-labelledby="organizers-heading"
      className={cn(
        jakarta.className,
        "relative isolate scroll-mt-24 overflow-hidden bg-[#2A0A5E] text-white",
      )}
    >
      <Image
        src="/images/organizers/bg.jpg"
        alt=""
        fill
        sizes="100vw"
        className="-z-10 object-cover"
        aria-hidden
      />

      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 sm:px-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.1fr)] lg:gap-10 lg:py-24">
        {/* Copy */}
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/15">
            <BarChart3 className="size-4 text-[#FFA45C]" aria-hidden />
            For Event Organizers
          </p>

          <h2
            id="organizers-heading"
            className="mt-6 text-4xl leading-[1.08] font-extrabold tracking-[-0.03em] sm:text-5xl lg:text-[3.3rem]"
          >
            Your event deserves a better way to{" "}
            <span className="bg-[linear-gradient(90deg,#C77DFF,#FF5FA2_55%,#FF9A4D)] bg-clip-text text-transparent">
              come together.
            </span>
          </h2>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#DCD0F7] sm:text-xl">
            From your first registration to the final attendee check-in,
            Convena gives you everything you need to create, manage and grow
            successful events.
          </p>

          <ul className="mt-9 space-y-6">
            {features.map(({ title, body, Icon, tile }) => (
              <li key={title} className="flex items-start gap-5">
                <span
                  aria-hidden
                  className="flex size-16 shrink-0 items-center justify-center rounded-2xl shadow-[0_14px_28px_-12px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.25)]"
                  style={{ backgroundImage: tile }}
                >
                  <Icon className="size-7 text-white" strokeWidth={1.75} />
                </span>
                <div>
                  <h3 className="text-xl font-bold tracking-tight">{title}</h3>
                  <p className="mt-1 max-w-md leading-relaxed text-[#CFC0F0]">
                    {body}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Button
              asChild
              className="h-16 rounded-full bg-white px-9 text-xl font-bold text-[#6D28F2] shadow-[0_16px_34px_-14px_rgba(0,0,0,0.6)] hover:bg-[#F6F1FF]"
            >
              <Link href="/events/new">
                Start Creating Events
                <ArrowRight className="size-5" aria-hidden />
              </Link>
            </Button>
            <span
              aria-hidden
              className="hidden h-12 w-px bg-white/25 sm:block"
            />
            <p className="text-base text-white/90">
              Everything you need. One powerful platform.
            </p>
          </div>
        </div>

        {/* Dashboard preview */}
        <div className="lg:-mr-12 xl:-mr-24">
          <div className="[perspective:1800px]">
            <Image
              src="/images/organizers/dashboard.webp"
              alt="The Convena organizer dashboard showing tickets sold, registrations, revenue, a ticket sales chart and upcoming events"
              width={1460}
              height={948}
              sizes="(min-width: 1280px) 52vw, (min-width: 1024px) 55vw, 92vw"
              className="h-auto w-full rounded-[2rem] shadow-[0_40px_80px_-24px_rgba(8,0,30,0.85)] lg:[transform:rotateY(-14deg)_rotateX(4deg)_rotateZ(-4deg)]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
