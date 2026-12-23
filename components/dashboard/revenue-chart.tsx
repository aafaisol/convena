"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import type { Bucket } from "@/lib/analytics-data";
import { formatNaira } from "@/lib/dashboard-data";

import { smoothPath } from "./performance-chart";

const HEIGHT = 300;
const M = { top: 22, right: 52, bottom: 30, left: 58 };
const INTERVALS = 5;

/** Smallest "round" top (1, 2, 2.5, 5 × a power of ten, times 5 intervals) that fits the data. */
function niceTop(max: number) {
  const raw = Math.max(max, 1) / INTERVALS;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw)!;
  return step * INTERVALS;
}

function nairaShort(n: number) {
  if (n === 0) return "₦0";
  if (n >= 1_000_000) return `₦${+(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1000) return `₦${+(n / 1000).toFixed(1)}K`;
  return `₦${n}`;
}

export function RevenueChart({ buckets }: { buckets: Bucket[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const peak = useMemo(() => buckets.reduce((best, b, i) => (b.revenue > buckets[best].revenue ? i : best), 0), [buckets]);
  const [picked, setPicked] = useState<number | null>(null);
  const active = picked !== null && picked < buckets.length ? picked : peak;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, Math.round(entry.contentRect.width))));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const g = useMemo(() => {
    const revTop = niceTop(Math.max(...buckets.map((b) => b.revenue)));
    const tixTop = niceTop(Math.max(...buckets.map((b) => b.tickets)));
    const innerW = width - M.left - M.right;
    const innerH = HEIGHT - M.top - M.bottom;
    const band = innerW / buckets.length;
    const x = (i: number) => M.left + band * (i + 0.5);
    const yRev = (v: number) => M.top + innerH - (v / revTop) * innerH;
    const yTix = (v: number) => M.top + innerH - (v / tixTop) * innerH;
    const ticks = Array.from({ length: INTERVALS + 1 }, (_, k) => k);
    const every = Math.max(1, Math.ceil(buckets.length / (width < 460 ? 4 : 10)));
    return {
      revTop,
      tixTop,
      band,
      x,
      yRev,
      yTix,
      ticks,
      base: M.top + innerH,
      pts: buckets.map((b, i) => ({ x: x(i), y: yRev(b.revenue) })),
      labelIdx: buckets.map((_, i) => i).filter((i) => i % every === 0),
    };
  }, [buckets, width]);

  const line = smoothPath(g.pts);
  const barW = Math.min(g.band * 0.55, 38);
  const point = g.pts[active];
  const tipLeft = Math.min(Math.max(point.x, 92), width - 92);

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const px = event.clientX - event.currentTarget.getBoundingClientRect().left;
    setPicked(Math.min(buckets.length - 1, Math.max(0, Math.floor((px - M.left) / g.band))));
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const last = buckets.length - 1;
    const next =
      event.key === "ArrowRight" ? Math.min(last, active + 1)
      : event.key === "ArrowLeft" ? Math.max(0, active - 1)
      : event.key === "Home" ? 0
      : event.key === "End" ? last
      : null;
    if (next === null) return;
    event.preventDefault();
    setPicked(next);
  }

  const b = buckets[active];

  return (
    <div>
      <div
        ref={box}
        tabIndex={0}
        role="group"
        aria-label="Chart of revenue and tickets sold over time. Use the left and right arrow keys to move between periods."
        onPointerMove={onPointerMove}
        onPointerLeave={() => setPicked(null)}
        onKeyDown={onKeyDown}
        onBlur={() => setPicked(null)}
        className="relative touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
        style={{ height: HEIGHT }}
      >
        <svg width={width} height={HEIGHT} aria-hidden className="block">
          <defs>
            <linearGradient id="bar-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#A97CF5" />
              <stop offset="100%" stopColor="#E9DDFB" />
            </linearGradient>
          </defs>
          {g.ticks.map((k) => {
            const y = M.top + ((HEIGHT - M.top - M.bottom) * (INTERVALS - k)) / INTERVALS;
            return (
              <g key={k}>
                <line x1={M.left} x2={width - M.right} y1={y} y2={y} stroke="#E4DAF6" strokeDasharray={k === 0 ? undefined : "3 4"} />
                <text x={M.left - 10} y={y + 4} textAnchor="end" fontSize="11" fill="#4A4862">
                  {nairaShort((g.revTop / INTERVALS) * k)}
                </text>
                <text x={width - M.right + 10} y={y + 4} textAnchor="start" fontSize="11" fill="#4A4862">
                  {((g.tixTop / INTERVALS) * k).toLocaleString("en-US")}
                </text>
              </g>
            );
          })}
          {buckets.map((bucket, i) => (
            <rect
              key={bucket.label}
              x={g.x(i) - barW / 2}
              y={g.yTix(bucket.tickets)}
              width={barW}
              height={Math.max(0, g.base - g.yTix(bucket.tickets))}
              rx="4"
              fill="url(#bar-fill)"
              opacity={i === active ? 1 : 0.85}
            />
          ))}
          {g.labelIdx.map((i) => (
            <text key={i} x={g.x(i)} y={HEIGHT - 8} textAnchor="middle" fontSize="11" fill="#4A4862">
              {buckets[i].label}
            </text>
          ))}
          <path d={line} fill="none" stroke="#6A12B8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {g.pts.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={i === active ? 6 : 3.5} fill={i === active ? "#fff" : "#6A12B8"} stroke="#6A12B8" strokeWidth={i === active ? 3 : 0} />
          ))}
        </svg>
        <div
          aria-hidden
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-[#14122B] px-3 py-2 text-xs text-white shadow-lg"
          style={{ left: tipLeft, top: Math.max(point.y - 14, 70) }}
        >
          <span className="block font-semibold">{b.longLabel}</span>
          <span className="mt-1 flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[#8B2BE0]" /> Revenue: {formatNaira(b.revenue)}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[#B58CF3]" /> Tickets: {b.tickets.toLocaleString("en-US")}
          </span>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {b.longLabel}: revenue {formatNaira(b.revenue)}, {b.tickets} tickets
      </p>
      <div className="sr-only">
      <table>
        <caption>Revenue and tickets sold</caption>
        <thead>
          <tr>
            <th scope="col">Period</th>
            <th scope="col">Revenue</th>
            <th scope="col">Tickets sold</th>
          </tr>
        </thead>
        <tbody>
          {buckets.map((x) => (
            <tr key={x.label}>
              <th scope="row">{x.longLabel}</th>
              <td>{formatNaira(x.revenue)}</td>
              <td>{x.tickets}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}
