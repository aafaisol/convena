import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import {
  ArrowRight,
  Check,
  Layers,
  Minus,
  Plus,
  Search,
  Ticket,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { jakarta } from "@/lib/fonts";
import { cn } from "@/lib/utils";

const overlayCard =
  "absolute bg-white shadow-[0_18px_40px_-16px_rgba(76,29,149,0.55)] ring-1 ring-[#EFE7FF]";

const bar = "h-1.5 rounded-full bg-[#E9E3F5]";

/* Little UI cards drawn over each photo. Purely decorative. */
function SearchOverlay() {
  const rows = [
    "linear-gradient(135deg,#2B1A7A,#D6249F)",
    "linear-gradient(135deg,#5B1B7A,#FF8A3D)",
  ];
  return (
    <div
      aria-hidden
      className={cn(overlayCard, "right-4 bottom-4 w-[44%] rounded-2xl p-2.5")}
    >
      <span className="absolute -top-4 -right-3 flex size-9 items-center justify-center rounded-full bg-white shadow-[0_8px_20px_-8px_rgba(76,29,149,0.6)] ring-1 ring-[#EFE7FF]">
        <Search className="size-[18px] text-[#6D28F2]" />
      </span>
      <div className="space-y-2">
        {rows.map((bg) => (
          <div key={bg} className="flex items-center gap-2">
            <div
              className="size-8 shrink-0 rounded-lg"
              style={{ backgroundImage: bg }}
            />
            <div className="flex-1 space-y-1.5">
              <div className={cn(bar, "w-full")} />
              <div className={cn(bar, "w-2/3")} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function BookOverlay() {
  return (
    <div
      aria-hidden
      className={cn(overlayCard, "right-4 bottom-4 w-[46%] rounded-2xl p-3")}
    >
      <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#14122B]">
        <Ticket className="size-3.5 text-[#6D28F2]" />
        Event Ticket
      </p>
      <div className={cn(bar, "mt-2 w-full")} />
      <div className="mx-auto mt-2.5 flex w-fit items-center rounded-full bg-[#F4EFFD] text-[#6D28F2]">
        <span className="flex size-6 items-center justify-center">
          <Minus className="size-3" />
        </span>
        <span className="w-5 text-center text-xs font-bold text-[#14122B]">
          1
        </span>
        <span className="flex size-6 items-center justify-center">
          <Plus className="size-3" />
        </span>
      </div>
      <div className="mt-2.5 rounded-full bg-[linear-gradient(90deg,#6D28F2,#B01DC9)] py-1.5 text-center text-[11px] font-semibold text-white">
        Book Ticket
      </div>
    </div>
  );
}

function TicketOverlay({ qrSvg }: { qrSvg: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        overlayCard,
        "bottom-4 left-4 w-[34%] rotate-[8deg] rounded-2xl p-2.5 ring-2 ring-[#6D28F2]/70",
      )}
    >
      <p className="text-center text-[11px] font-bold text-[#14122B]">
        My Ticket
      </p>
      <div className="relative mx-auto mt-1.5 aspect-square w-[78%]">
        <div
          className="h-full w-full [&>svg]:h-full [&>svg]:w-full"
          dangerouslySetInnerHTML={{ __html: qrSvg }}
        />
        <span className="absolute -right-2 -bottom-2 flex size-6 items-center justify-center rounded-full bg-[#22C55E] ring-2 ring-white">
          <Check className="size-3.5 text-white" strokeWidth={3} />
        </span>
      </div>
    </div>
  );
}

export async function HowItWorks() {
  const qrSvg = await QRCode.toString("CONVENA-DEMO-TICKET", {
    type: "svg",
    margin: 0,
    errorCorrectionLevel: "M",
    color: { dark: "#14122B", light: "#0000" },
  });

  const steps = [
    {
      n: "01",
      title: "Discover",
      body: "Explore exciting events, find what interests you and choose your next experience.",
      image: "/images/how-it-works/discover.jpg",
      alt: "Friends smiling as they paint together at a creative workshop",
      objectPosition: "55% 50%",
      overlay: <SearchOverlay />,
    },
    {
      n: "02",
      title: "Book",
      body: "Secure your spot with a seamless registration and ticket purchasing experience.",
      image: "/images/how-it-works/book.jpg",
      alt: "Two guests chatting at an evening rooftop networking event",
      objectPosition: "40% 50%",
      overlay: <BookOverlay />,
    },
    {
      n: "03",
      title: "Experience",
      body: "Receive your digital ticket, show up and enjoy the moment.",
      image: "/images/how-it-works/experience.jpg",
      alt: "Festival-goers dancing and laughing at an outdoor concert at sunset",
      objectPosition: "35% 50%",
      overlay: <TicketOverlay qrSvg={qrSvg} />,
    },
  ];

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-heading"
      className={cn(
        jakarta.className,
        "relative isolate scroll-mt-24 overflow-hidden bg-[linear-gradient(180deg,#FDFBFF,#F8F3FF)]",
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-32 -right-28 h-[26rem] w-[34rem] rounded-full bg-[radial-gradient(closest-side,#EFE3FF,rgba(239,227,255,0))]" />
        <div className="absolute -bottom-40 -left-24 h-[22rem] w-[40rem] rounded-full bg-[radial-gradient(closest-side,#EFE3FF,rgba(239,227,255,0))]" />
        <div className="absolute -right-24 -bottom-44 h-[22rem] w-[36rem] rounded-full bg-[radial-gradient(closest-side,#F1E6FF,rgba(241,230,255,0))]" />
      </div>

      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
        {/* Heading */}
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <p className="inline-flex items-center gap-2 rounded-full bg-[#F1EAFE] px-4 py-2 text-sm font-semibold text-[#3B1A8F]">
            <Layers className="size-4 text-[#6D28F2]" aria-hidden />
            How Convena Works
          </p>
          <h2
            id="how-heading"
            className="mt-5 text-4xl leading-[1.1] font-extrabold tracking-[-0.03em] text-[#14122B] sm:text-5xl"
          >
            Your next experience is just{" "}
            <span className="bg-[linear-gradient(90deg,#6D28F2,#B01DC9)] bg-clip-text text-transparent">
              a few clicks away.
            </span>
          </h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#5B5B70]">
            Whether you&apos;re attending an event or bringing one to life,
            Convena makes everything simpler.
          </p>
        </div>

        {/* Steps */}
        <ol className="mx-auto mt-14 grid max-w-xl gap-8 lg:max-w-none lg:grid-cols-3 lg:gap-10">
          {steps.map((step, i) => (
            <li
              key={step.n}
              className="relative rounded-3xl bg-white shadow-[0_18px_44px_-24px_rgba(76,29,149,0.4)] ring-1 ring-[#EFE8FB]"
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-t-3xl">
                <Image
                  src={step.image}
                  alt={step.alt}
                  fill
                  sizes="(min-width: 1024px) 30vw, (min-width: 576px) 576px, 92vw"
                  className="object-cover"
                  style={{ objectPosition: step.objectPosition }}
                />
                {step.overlay}
              </div>

              <div className="flex gap-4 p-6">
                <span
                  aria-hidden
                  className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-[#F1EAFE] text-2xl font-extrabold text-[#6D28F2]"
                >
                  {step.n}
                </span>
                <div>
                  <h3 className="text-2xl font-extrabold tracking-tight text-[#14122B]">
                    <span className="sr-only">Step {i + 1}: </span>
                    {step.title}
                  </h3>
                  <p className="mt-1.5 leading-relaxed text-[#5B5B70]">
                    {step.body}
                  </p>
                </div>
              </div>

              {/* Dotted connector between cards (desktop only) */}
              {i < steps.length - 1 && (
                <svg
                  aria-hidden
                  viewBox="0 0 40 24"
                  className="pointer-events-none absolute top-[52%] -right-10 hidden h-6 w-10 text-[#7B2FF7] lg:block"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray="0.1 6"
                >
                  <path d="M2 22 C 14 22, 26 4, 38 2" />
                </svg>
              )}
            </li>
          ))}
        </ol>

        <div className="mt-14 flex justify-center">
          <Button
            asChild
            className="h-16 rounded-full bg-[linear-gradient(90deg,#6D28F2,#B01DC9)] px-10 text-xl font-bold text-white shadow-[0_16px_34px_-14px_rgba(109,40,242,0.75)] hover:opacity-95"
          >
            <Link href="/events/new">
              Create Your Event
              <ArrowRight className="size-5" aria-hidden />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
