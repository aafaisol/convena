"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import type { ReportPoint } from "@/lib/admin-reports-data";
import { smoothPath } from "@/components/dashboard/performance-chart";

const HEIGHT = 330;
const M = { top: 16, right: 16, bottom: 30, left: 46 };
const LINE = "#6A12B8";

const STEPS = [1, 2, 2.5, 4, 5, 10];
function stepFor(max: number, intervals: number) {
  const rough = max / intervals;
  const pow = 10 ** Math.floor(Math.log10(rough));
  return STEPS.map((s) => s * pow).find((s) => s >= rough)!;
}
const compactRaw = (v: number) => (v >= 1_000_000 ? `${+(v / 1_000_000).toFixed(1)}M` : v >= 1_000 ? `${+(v / 1_000).toFixed(0)}K` : String(v));
const prefix = (kind: "naira" | "count") => (kind === "naira" ? "₦" : "");

/** A daily series as a smooth area (money or counts), with a tooltip you can drive by pointer or arrow keys. */
export function ReportTrendChart({ data, kind, noun }: { data: ReportPoint[]; kind: "naira" | "count"; noun: string }) {
  const box = useRef<HTMLDivElement>(null);
  const gradient = useId();
  const [width, setWidth] = useState(640);
  const [picked, setPicked] = useState<number | null>(null);
  const last = data.length - 1;
  const active = picked !== null && picked <= last ? picked : last;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, Math.round(entry.contentRect.width))));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const g = useMemo(() => {
    const intervals = 5;
    const step = stepFor(Math.max(...data.map((p) => p.value)), intervals);
    const top = step * intervals;
    const innerW = width - M.left - M.right;
    const innerH = HEIGHT - M.top - M.bottom;
    const x = (i: number) => M.left + (last === 0 ? innerW / 2 : (innerW * i) / last);
    const y = (v: number) => M.top + innerH - (v / top) * innerH;
    const pts = data.map((p, i) => ({ x: x(i), y: y(p.value) }));
    const labelCount = Math.max(3, Math.floor(innerW / 80));
    const every = Math.max(1, Math.round(last / (labelCount - 1)));
    const marks = data.map((_, i) => i).filter((i) => (last - i) % every === 0);
    return { pts, y, step, ticks: Array.from({ length: intervals + 1 }, (_, k) => k), marks, base: y(0), innerW };
  }, [data, width, last]);

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const px = event.clientX - event.currentTarget.getBoundingClientRect().left - M.left;
    setPicked(Math.min(last, Math.max(0, Math.round((px / g.innerW) * last))));
  }
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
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

  const pt = g.pts[active];
  const tipLeft = Math.min(Math.max(pt.x, 66), width - 66);
  const path = smoothPath(g.pts);

  return (
    <div>
      <div
        ref={box}
        tabIndex={0}
        role="group"
        aria-label={`Chart of ${noun} per day. Use the left and right arrow keys to move between days.`}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setPicked(null)}
        onKeyDown={onKeyDown}
        onBlur={() => setPicked(null)}
        className="relative touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
        style={{ height: HEIGHT }}
      >
        <svg width={width} height={HEIGHT} aria-hidden className="block max-w-full">
          <defs>
            <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#A66BFF" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#A66BFF" stopOpacity="0.03" />
            </linearGradient>
          </defs>
          {g.ticks.map((k) => {
            const yy = g.y(k * g.step);
            return (
              <g key={k}>
                <line x1={M.left} x2={width - M.right} y1={yy} y2={yy} stroke="#E4DAF6" strokeDasharray={k === 0 ? undefined : "3 4"} />
                <text x={M.left - 8} y={yy + 4} textAnchor="end" fontSize="11" fill="#5B5B70">
                  {compactRaw(k * g.step)}
                </text>
              </g>
            );
          })}
          <path d={`${path} L${g.pts[last].x} ${g.base} L${g.pts[0].x} ${g.base} Z`} fill={`url(#${gradient})`} />
          <path d={path} fill="none" stroke={LINE} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {g.marks.map((i) => (
            <g key={i}>
              <circle cx={g.pts[i].x} cy={g.pts[i].y} r="3.5" fill="#fff" stroke={LINE} strokeWidth="2" />
              <text x={g.pts[i].x} y={HEIGHT - 8} textAnchor={i === 0 ? "start" : i === last ? "end" : "middle"} fontSize="11" fill="#5B5B70">
                {data[i].label}
              </text>
            </g>
          ))}
          <circle cx={pt.x} cy={pt.y} r="6" fill="#fff" stroke={LINE} strokeWidth="3" />
        </svg>
        <div
          aria-hidden
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-[#14122B] px-3 py-2 text-xs text-white shadow-lg"
          style={{ left: tipLeft, top: Math.max(pt.y - 14, 56) }}
        >
          <span className="block text-white/70">{data[active].label}</span>
          <span className="font-bold">{prefix(kind)}{data[active].value.toLocaleString("en-US")}{kind === "count" ? ` ${noun}` : ""}</span>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {data[active].label}: {prefix(kind)}{data[active].value} {kind === "count" ? noun : ""}
      </p>
      <table className="sr-only">
        <caption>Daily {noun}</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">{noun}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((p, i) => (
            <tr key={i}>
              <th scope="row">{p.label}</th>
              <td>{p.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
