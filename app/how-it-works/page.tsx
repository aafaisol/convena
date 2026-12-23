import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BarChart3, CalendarDays, Layers, QrCode, Shield, Ticket, UserPlus, Users, Zap, type LucideIcon } from "lucide-react";

import { EventsHeader } from "@/components/site/events-header";
import { SiteFooter } from "@/components/site/site-footer";
import { jakarta } from "@/lib/fonts";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "How It Works | Convena",
  description: "Whether you're an organizer or an attendee, Convena makes event management and ticketing easy, secure and seamless.",
};

type Step = { title: string; text: string; Icon: LucideIcon };

const ORGANIZER_STEPS: Step[] = [
  { title: "Create Your Account", text: "Sign up and set up your organizer profile.", Icon: UserPlus },
  { title: "Create an Event", text: "Add event details, set ticket types and pricing.", Icon: CalendarDays },
  { title: "Manage & Grow", text: "Track sales, check in attendees and grow your audience.", Icon: BarChart3 },
];
const ATTENDEE_STEPS: Step[] = [
  { title: "Discover Events", text: "Browse events by category, location or interest.", Icon: Ticket },
  { title: "Get Your Ticket", text: "Secure your spot with a few clicks.", Icon: Ticket },
  { title: "Attend the Event", text: "Present your e-ticket at the venue and enjoy the experience.", Icon: QrCode },
];

const VALUES: Step[] = [
  { title: "Secure & Reliable", text: "Your tickets and payments are always safe.", Icon: Shield },
  { title: "Fast & Simple", text: "Create, discover and book events in minutes.", Icon: Zap },
  { title: "Built for Everyone", text: "For organizations, communities, brands and individuals.", Icon: Users },
  { title: "All in One Place", text: "Event creation, ticketing, check-in and analytics.", Icon: Layers },
];

function StepRow({ label, steps, tone }: { label: string; steps: Step[]; tone: "purple" | "peach" }) {
  const peach = tone === "peach";
  return (
    <div className={cn("grid items-stretch gap-4 rounded-3xl p-5 lg:grid-cols-[9rem_minmax(0,1fr)] lg:gap-6 lg:p-6", peach ? "bg-[#FFF3E6]" : "bg-[#F4ECFF]")}>
      <h3 className={cn("flex items-center text-2xl leading-tight font-extrabold lg:border-r lg:pr-6", peach ? "text-[#7A2B0E] lg:border-[#F5DCC4]" : "text-[#4B0F93] lg:border-[#E4D3FB]")}>
        <span>For {label}</span>
      </h3>
      <ol className="grid gap-5 md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="relative flex gap-4">
            <span aria-hidden className={cn("grid size-14 shrink-0 place-items-center rounded-2xl", peach ? "bg-[#FBE3CE] text-[#7A2B0E]" : "bg-[#E8D9FC] text-[#4B0F93]")}>
              <s.Icon className="size-7" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <p className="flex items-baseline gap-2 text-lg font-extrabold text-[#14122B]">
                <span className="text-2xl">{i + 1}</span> {s.title}
              </p>
              <p className="mt-1 text-[0.95rem] leading-relaxed text-[#3A3852]">{s.text}</p>
            </div>
            {i < steps.length - 1 && <ArrowRight aria-hidden className="absolute top-5 -right-5 hidden size-5 text-[#4B0F93] md:block" />}
          </li>
        ))}
      </ol>
    </div>
  );
}

function WayCard({ src, bg, Icon, title, text }: { src: string; bg: string; Icon: LucideIcon; title: string; text: string }) {
  return (
    <div className={cn("relative overflow-hidden rounded-3xl", bg)}>
      <div className="p-6 pb-4 sm:p-8 sm:pb-5">
        <Icon aria-hidden className="size-9 text-[#4B0F93]" strokeWidth={1.75} />
        <h3 className="mt-3 text-3xl font-extrabold text-[#14122B]">{title}</h3>
        <p className="mt-2 max-w-md text-[#3A3852]">{text}</p>
      </div>
      <Image src={src} alt="" width={1200} height={765} sizes="(min-width: 768px) 46vw, 100vw" className="h-auto w-full" />
    </div>
  );
}

export default function HowItWorksPage() {
  return (
    <>
      <EventsHeader active="How it Works" />
      <main className={cn(jakarta.className, "bg-[#FDFBFF]")}>
        <section aria-labelledby="hiw-hero" className="relative isolate overflow-hidden bg-[#2A0A57]">
          <Image src="/images/how-it-works-hero.jpg" alt="" fill priority sizes="100vw" className="-z-10 object-cover object-[85%_78%]" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#2A0A57_0%,rgba(42,10,87,0.92)_38%,rgba(42,10,87,0.35)_66%,rgba(42,10,87,0)_100%)]" />
          <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:py-16">
            <p className="text-sm font-bold tracking-[0.2em] text-white/85 uppercase">How it works</p>
            <h1 id="hiw-hero" className="mt-3 max-w-2xl text-4xl leading-[1.08] font-extrabold tracking-tight text-white sm:text-5xl">
              A simple way to create, discover and attend events
            </h1>
            <p className="mt-4 max-w-xl text-lg text-white/90">Whether you&rsquo;re an organizer or an attendee, Convena makes event management and ticketing easy, secure and seamless.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/signup/organizer" className="inline-flex h-12 items-center gap-2 rounded-full bg-[#F1EAFE] px-6 font-bold text-[#4B0F93] outline-none hover:bg-white focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#2A0A57]">
                Create an Event <ArrowRight className="size-5" aria-hidden />
              </Link>
              <Link href="/events" className="inline-flex h-12 items-center rounded-full border-2 border-white/80 px-6 font-bold text-white outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#2A0A57]">
                Browse Events
              </Link>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-7xl space-y-14 px-5 py-12 sm:px-8 lg:py-16">
          <section aria-labelledby="two-ways">
            <div className="text-center">
              <h2 id="two-ways" className="text-3xl font-extrabold tracking-tight text-[#14122B] sm:text-4xl">
                Two ways to use Convena
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-lg text-[#3A3852]">Convena is for everyone — event organizers who want to bring their ideas to life, and attendees who want to discover and attend amazing events.</p>
            </div>
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              <WayCard src="/images/how-organizers.jpg" bg="bg-[#EEE2FF]" Icon={CalendarDays} title="For Organizers" text="Plan, promote and manage your events from start to finish." />
              <WayCard src="/images/how-attendees.jpg" bg="bg-[#FDEEDC]" Icon={Ticket} title="For Attendees" text="Discover events, get tickets and attend with ease." />
            </div>
          </section>

          <section aria-labelledby="steps-title">
            <div className="text-center">
              <h2 id="steps-title" className="text-3xl font-extrabold tracking-tight text-[#14122B] sm:text-4xl">
                How it works
              </h2>
              <p className="mt-3 text-lg text-[#3A3852]">Get started in a few simple steps.</p>
            </div>
            <div className="mt-8 space-y-5">
              <StepRow label="Organizers" steps={ORGANIZER_STEPS} tone="purple" />
              <StepRow label="Attendees" steps={ATTENDEE_STEPS} tone="peach" />
            </div>
          </section>

          <section aria-label="Why Convena">
            <ul className="grid gap-6 rounded-3xl bg-[#F4ECFF] p-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:p-8">
              {VALUES.map((v, i) => (
                <li key={v.title} className={cn("lg:px-6", i > 0 && "lg:border-l lg:border-[#E0CFFA]", i === 0 && "lg:pl-0")}>
                  <v.Icon aria-hidden className="size-9 text-[#4B0F93]" strokeWidth={1.75} />
                  <h3 className="mt-3 text-xl font-extrabold text-[#14122B]">{v.title}</h3>
                  <p className="mt-1 text-[0.95rem] text-[#3A3852]">{v.text}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
