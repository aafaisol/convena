import Image from "next/image";
import { CalendarDays, Clock, MapPin } from "lucide-react";

/** A decorative, non-scannable pattern. Real tickets will use the `qrcode` package with a signed ticket id. */
function samplePattern(seed: string, size = 25) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const cells: [number, number][] = [];
  const inFinder = (x: number, y: number) =>
    (x < 8 && y < 8) || (x >= size - 8 && y < 8) || (x < 8 && y >= size - 8);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (inFinder(x, y)) continue;
      h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
      if (h >>> 28 < 7) cells.push([x, y]);
    }
  }
  return { size, cells };
}

function finder(x: number, y: number) {
  return (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width="7" height="7" fill="#14122B" />
      <rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" />
      <rect x={x + 2} y={y + 2} width="3" height="3" fill="#14122B" />
    </g>
  );
}

export function TicketPreview({
  title,
  date,
  time,
  venue,
  code,
}: {
  title: string;
  date: string;
  time: string;
  venue: string;
  code: string;
}) {
  const { size, cells } = samplePattern(code);

  return (
    <div className="relative overflow-hidden rounded-2xl border-2 border-[#4B14A0] bg-white">
      <div className="relative overflow-hidden bg-gradient-to-br from-[#2A0A5E] via-[#4B14A0] to-[#6D28F2] px-5 pb-7 pt-5 text-white">
        <div aria-hidden className="absolute -right-10 -top-10 size-44 rounded-full bg-[#B01DC9]/40 blur-3xl" />
        <div aria-hidden className="absolute -bottom-12 left-6 size-40 rounded-full bg-[#F0524D]/25 blur-3xl" />
        <Image src="/brand/convena-logo-white.png" alt="Convena" width={640} height={173} className="relative h-6 w-auto" />
        <h3 className="relative mt-5 text-xl font-extrabold leading-tight">{title}</h3>
        <ul className="relative mt-4 space-y-2 text-sm text-white/90">
          <li className="flex items-center gap-2.5">
            <CalendarDays className="size-4 shrink-0" aria-hidden /> {date}
          </li>
          <li className="flex items-center gap-2.5">
            <Clock className="size-4 shrink-0" aria-hidden /> {time}
          </li>
          <li className="flex items-center gap-2.5">
            <MapPin className="size-4 shrink-0" aria-hidden /> {venue}
          </li>
        </ul>
      </div>

      <div className="relative border-t-2 border-dashed border-[#D9C9F7] px-5 py-5 text-center">
        <span aria-hidden className="absolute -left-3.5 -top-3.5 size-6 rounded-full border-2 border-[#4B14A0] bg-white" />
        <span aria-hidden className="absolute -right-3.5 -top-3.5 size-6 rounded-full border-2 border-[#4B14A0] bg-white" />
        <svg viewBox={`0 0 ${size} ${size}`} aria-hidden className="mx-auto size-28" shapeRendering="crispEdges">
          <rect width={size} height={size} fill="#fff" />
          {cells.map(([x, y]) => (
            <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#14122B" />
          ))}
          {finder(0, 0)}
          {finder(size - 7, 0)}
          {finder(0, size - 7)}
        </svg>
        <p className="mt-2 text-sm font-semibold tracking-wide text-[#14122B]">{code}</p>
        <p className="text-xs text-[#5B5B70]">Sample preview. Real tickets get a unique scannable code.</p>
      </div>
    </div>
  );
}
