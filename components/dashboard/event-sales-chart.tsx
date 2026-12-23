"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { formatNaira } from "@/lib/dashboard-data";
import type { SalesDay } from "@/lib/event-tickets";

const HEIGHT = 280;
const M = { top: 16, right: 52, bottom: 30, left: 40 };
const BAR = "#6A12B8";
const LINE = "#C084FC";

/** Smallest "round" step (1, 2, 2.5, 5, 10 × a power of ten) that is at least v. */
function nice(v: number) {
  const pow = 10 ** Math.floor(Math.log10(v));
  const n = v / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pow;
}
const compact = (v: number) => (v >= 1e6 ? `${+(v / 1e6).toFixed(2)}M` : v >= 1e3 ? `${+(v / 1e3).toFixed(1)}K` : String(Math.round(v)));

/** Tickets sold per day (bars, left axis) and total revenue so far (line, right axis). */
export function EventSalesChart({ data }: { data: SalesDay[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [picked, setPicked] = useState<number | null>(null);
  const last = data.length - 1;
  const active = picked ?? last;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (data.length === 0) return null;
  const maxT = Math.max(4, ...data.map((d) => d.tickets));
  const maxR = Math.max(4000, ...data.map((d) => d.revenue));
  const stepT = nice(maxT / 4);
  const stepR = nice(maxR / 4);
  const topT = stepT * 4;
  const topR = stepR * 4;
  const innerW = width - M.left - M.right;
  const innerH = HEIGHT - M.top - M.bottom;
  const slot = innerW / data.length;
  const x = (i: number) => M.left + slot * i + slot / 2;
  const yT = (v: number) => M.top + innerH - (v / topT) * innerH;
  const yR = (v: number) => M.top + innerH - (v / topR) * innerH;
  const barW = Math.max(3, Math.min(22, slot * 0.62));
  const every = Math.max(1, Math.round(data.length / (width < 520 ? 4 : 7)));
  const line = data.map((d, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${yR(d.revenue).toFixed(1)}`).join("");
  const a = data[active];
  const tipLeft = Math.min(Math.max(x(active), 80), width - 80);

  function move(e: PointerEvent<HTMLDivElement>) {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    setPicked(Math.min(last, Math.max(0, Math.floor((px - M.left) / slot))));
  }
  function key(e: KeyboardEvent<HTMLDivElement>) {
    const n = e.key === "ArrowRight" ? Math.min(last, active + 1) : e.key === "ArrowLeft" ? Math.max(0, active - 1) : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (n === null) return;
    e.preventDefault();
    setPicked(n);
  }

  return (
    <div>
      <div
        ref={box}
        tabIndex={0}
        role="group"
        aria-label="Chart of tickets sold per day and total revenue. Use the left and right arrow keys to move between days."
        onPointerMove={move}
        onPointerLeave={() => setPicked(null)}
        onKeyDown={key}
        onBlur={() => setPicked(null)}
        className="relative touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
        style={{ height: HEIGHT }}
      >
        <svg width={width} height={HEIGHT} aria-hidden className="block max-w-full">
          {[0, 1, 2, 3, 4].map((k) => (
            <g key={k}>
              <line x1={M.left} x2={width - M.right} y1={yT(k * stepT)} y2={yT(k * stepT)} stroke="#E4DAF6" strokeDasharray={k === 0 ? undefined : "3 4"} />
              <text x={M.left - 8} y={yT(k * stepT) + 4} textAnchor="end" fontSize="11" fill="#5B5B70">{compact(k * stepT)}</text>
              <text x={width - M.right + 8} y={yR(k * stepR) + 4} textAnchor="start" fontSize="11" fill="#5B5B70">{compact(k * stepR)}</text>
            </g>
          ))}
          {data.map((d, i) => (
            <rect key={i} x={x(i) - barW / 2} y={yT(d.tickets)} width={barW} height={Math.max(0, yT(0) - yT(d.tickets))} rx={Math.min(4, barW / 2)} fill={BAR} opacity={i === active ? 1 : 0.85} />
          ))}
          <path d={line} fill="none" stroke={LINE} strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
          {data.map((d, i) => (last - i) % every === 0 && (
            <text key={i} x={x(i)} y={HEIGHT - 8} textAnchor="middle" fontSize="11" fill="#5B5B70">{d.label}</text>
          ))}
          <circle cx={x(active)} cy={yR(a.revenue)} r="5" fill="#fff" stroke={LINE} strokeWidth="3" />
        </svg>
        <div aria-hidden className="pointer-events-none absolute -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#14122B] px-3 py-2 text-xs text-white shadow-lg" style={{ left: tipLeft, top: 4 }}>
          <p className="font-bold">{a.label}</p>
          <p>{a.tickets} ticket{a.tickets === 1 ? "" : "s"} sold that day</p>
          <p>{formatNaira(a.revenue)} total revenue</p>
        </div>
      </div>
      <table className="sr-only">
        <caption>Tickets sold per day and total revenue so far</caption>
        <thead><tr><th>Day</th><th>Tickets sold</th><th>Total revenue</th></tr></thead>
        <tbody>{data.map((d) => <tr key={d.label}><td>{d.label}</td><td>{d.tickets}</td><td>{formatNaira(d.revenue)}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
