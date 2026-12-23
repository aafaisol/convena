import Image from "next/image";
import { Bird, Crown, GraduationCap, Ticket, Users, type LucideIcon } from "lucide-react";

import { formatNaira } from "@/lib/dashboard-data";
import { toNum, type TicketCategory } from "@/lib/validation/ticket-type";

export const CATEGORY_ICON: Record<TicketCategory | "", LucideIcon> = {
  general: Ticket,
  vip: Crown,
  student: GraduationCap,
  "early-bird": Bird,
  group: Users,
  "": Ticket,
};

/** Decorative bars only. The real ticket will carry a QR code made from a signed ticket id. */
function bars(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const out: { x: number; w: number }[] = [];
  let x = 0;
  while (x < 118) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    const w = 1 + (h >>> 29) % 3;
    out.push({ x, w });
    x += w + 1 + ((h >>> 26) % 2);
  }
  return out;
}

export function TicketCardPreview({ name, category, description, price, earlyBirdPrice, seed }: { name: string; category: TicketCategory | ""; description: string; price: string; earlyBirdPrice?: string; seed: string }) {
  const Icon = CATEGORY_ICON[category];
  const regular = toNum(price);
  const early = earlyBirdPrice ? toNum(earlyBirdPrice) : Number.NaN;
  const shown = !Number.isNaN(early) ? early : regular;
  const label = Number.isNaN(shown) ? "\u20A60" : shown === 0 ? "Free" : formatNaira(shown);

  return (
    <div className="relative flex overflow-hidden rounded-2xl bg-gradient-to-br from-[#2A0A5E] via-[#4B14A0] to-[#7A1FD0] text-white">
      <div aria-hidden className="absolute -right-6 -top-14 size-44 rounded-full bg-[#B01DC9]/40 blur-2xl" />
      <div className="relative min-w-0 flex-1 p-5">
        <Image src="/brand/convena-logo-white.png" alt="Convena" width={640} height={173} className="h-5 w-auto" />
        <div className="mt-4 flex items-center gap-3">
          <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-xl bg-white/15 text-[#FFD36B]">
            <Icon className="size-6" />
          </span>
          <p className="min-w-0 break-words text-2xl font-extrabold leading-tight">{name.trim() || "Ticket name"}</p>
        </div>
        <p className="mt-3 line-clamp-3 break-words border-t border-white/20 pt-3 text-sm leading-snug text-white/85">{description.trim() || "Your ticket description will show here."}</p>
      </div>

      <div className="relative flex w-[7.5rem] shrink-0 flex-col items-center justify-center gap-3 border-l-2 border-dashed border-white/40 bg-black/15 px-3 py-5 sm:w-36">
        <span aria-hidden className="absolute -top-2.5 left-0 size-5 -translate-x-[calc(50%+1px)] rounded-full bg-white" />
        <span aria-hidden className="absolute -bottom-2.5 left-0 size-5 -translate-x-[calc(50%+1px)] rounded-full bg-white" />
        <div className="text-center">
          <p className="text-xl font-extrabold sm:text-2xl">{label}</p>
          {!Number.isNaN(early) && !Number.isNaN(regular) && <p className="text-xs text-white/70 line-through">{formatNaira(regular)}</p>}
        </div>
        <svg aria-hidden viewBox="0 0 120 40" className="h-9 w-full" preserveAspectRatio="none">
          {bars(seed).map((b) => (
            <rect key={b.x} x={b.x} y="0" width={b.w} height="40" fill="#fff" />
          ))}
        </svg>
      </div>
    </div>
  );
}
