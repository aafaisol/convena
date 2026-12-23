"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { formatNaira } from "@/lib/dashboard-data";
import { compactNaira, type DayPoint } from "@/lib/sales-data";

import { smoothPath } from "./performance-chart";

const HEIGHT = 260;
const M = { top: 20, right: 16, bottom: 30, left: 48 };

/** 100K, 250K, 1M. Axis labels, so no currency sign. */
const axis = (n: number) => (n >= 1_000_000 ? `${n / 1_000_000}M` : n >= 1_000 ? `${n / 1_000}K` : String(n));

function niceStep(max: number) {
  const raw = (max || 100_000) / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const f = raw / pow;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * pow;
}

export function SalesChart({ data }: { data: DayPoint[] }) {
  const box = useRef<HTMLDivElement>(null);
  const fill = useId().replace(/:/g, "");
  const [width, setWidth] = useState(560);
  const [picked, setPicked] = useState<number | null>(null);
  const peak = useMemo(() => data.reduce((best, p, i) => (p.value > data[best].value ? i : best), 0), [data]);
  const active = picked !== null && picked < data.length ? picked : peak;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(260, Math.round(entry.contentRect.width))));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const g = useMemo(() => {
    const max = Math.max(...data.map((p) => p.value));
    const step = niceStep(max);
    const top = Math.max(step, Math.ceil(max / step) * step);
    const innerW = width - M.left - M.right;
    const innerH = HEIGHT - M.top - M.bottom;
    const x = (i: number) => M.left + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
    const y = (v: number) => M.top + innerH - (v / top) * innerH;
    const pts = data.map((p, i) => ({ x: x(i), y: y(p.value) }));
    const ticks: number[] = [];
    for (let t = 0; t <= top + 1e-6; t += step) ticks.push(t);
    const labelCount = width < 420 ? 4 : 7;
    const every = Math.max(1, Math.round((data.length - 1) / (labelCount - 1)));
    const xLabels = data.map((_, i) => i).filter((i) => (data.length - 1 - i) % every === 0);
    return { y, pts, ticks, xLabels, base: y(0), showDots: data.length <= 14 };
  }, [data, width]);

  const line = smoothPath(g.pts);
  const area = `${line}L${g.pts[g.pts.length - 1].x},${g.base}L${g.pts[0].x},${g.base}Z`;
  const point = g.pts[active];

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - rect.left;
    let best = 0;
    g.pts.forEach((p, i) => {
      if (Math.abs(p.x - px) < Math.abs(g.pts[best].x - px)) best = i;
    });
    setPicked(best);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const last = data.length - 1;
    const next = event.key === "ArrowRight" ? Math.min(last, active + 1) : event.key === "ArrowLeft" ? Math.max(0, active - 1) : event.key === "Home" ? 0 : event.key === "End" ? last : null;
    if (next === null) return;
    event.preventDefault();
    setPicked(next);
  }

  const tipLeft = Math.min(Math.max(point.x, 64), width - 64);

  return (
    <div>
      <div
        ref={box}
        tabIndex={0}
        role="group"
        aria-label="Line chart of daily ticket sales in naira. Use the left and right arrow keys to move between days."
        onPointerMove={onPointerMove}
        onPointerLeave={() => setPicked(null)}
        onKeyDown={onKeyDown}
        onBlur={() => setPicked(null)}
        className="relative touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
        style={{ height: HEIGHT }}
      >
        <svg width={width} height={HEIGHT} aria-hidden className="block">
          <defs>
            <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6D28F2" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#6D28F2" stopOpacity="0" />
            </linearGradient>
          </defs>
          {g.ticks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={width - M.right} y1={g.y(t)} y2={g.y(t)} stroke="#E4DAF6" strokeDasharray={t === 0 ? undefined : "3 4"} />
              <text x={M.left - 10} y={g.y(t) + 4} textAnchor="end" fontSize="11" fill="#5B5B70">
                {axis(t)}
              </text>
            </g>
          ))}
          {g.xLabels.map((i) => (
            <text key={i} x={g.pts[i].x} y={HEIGHT - 8} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} fontSize="11" fill="#5B5B70">
              {data[i].label}
            </text>
          ))}
          <path d={area} fill={`url(#${fill})`} />
          <path d={line} fill="none" stroke="#6D28F2" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {g.showDots && g.pts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="3.5" fill="#fff" stroke="#6D28F2" strokeWidth="2" />)}
          <line x1={point.x} x2={point.x} y1={point.y} y2={g.base} stroke="#6D28F2" strokeOpacity="0.35" strokeDasharray="3 3" />
          <circle cx={point.x} cy={point.y} r="6" fill="#fff" stroke="#6D28F2" strokeWidth="3" />
        </svg>
        <div
          aria-hidden
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-[#14122B] px-3 py-1.5 text-center text-xs text-white shadow-lg"
          style={{ left: tipLeft, top: Math.max(point.y - 14, 34) }}
        >
          <span className="block text-white/70">{data[active].label}</span>
          <span className="font-bold">{formatNaira(data[active].value)}</span>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {data[active].label}: {formatNaira(data[active].value)}
      </p>
      <div className="sr-only">
        <table>
          <caption>Daily ticket sales</caption>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Sales</th>
            </tr>
          </thead>
          <tbody>
            {data.map((p) => (
              <tr key={p.day}>
                <th scope="row">{p.label}</th>
                <td>{formatNaira(p.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export const TYPE_COLORS = ["#6A12B8", "#C084FC", "#F472B6", "#5B8DEF", "#F59E0B"];

export function SalesDonut({ slices, total }: { slices: { name: string; value: number; pct: number }[]; total: number }) {
  const R = 62;
  const C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
      <div className="relative mx-auto size-44 shrink-0 sm:mx-0 sm:size-48">
        <svg viewBox="0 0 160 160" aria-hidden className="size-full -rotate-90">
          <circle cx="80" cy="80" r={R} fill="none" stroke="#EFE8FA" strokeWidth="22" />
          {total > 0 &&
            slices.map((s, i) => {
              const len = (s.value / total) * C;
              const dash = `${Math.max(0, len - (slices.filter((x) => x.value > 0).length > 1 ? 1.5 : 0))} ${C}`;
              const el = <circle key={s.name} cx="80" cy="80" r={R} fill="none" stroke={TYPE_COLORS[i % TYPE_COLORS.length]} strokeWidth="22" strokeDasharray={dash} strokeDashoffset={-offset} />;
              offset += len;
              return el;
            })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-xl font-extrabold text-[#14122B]">{compactNaira(total)}</p>
            <p className="text-sm text-[#4A4862]">Total Sales</p>
          </div>
        </div>
      </div>

      <ul className="min-w-[14rem] flex-1 space-y-3" aria-label="Sales by ticket type">
        {slices.map((s, i) => (
          <li key={s.name} className="grid grid-cols-[auto_minmax(0,1fr)_auto_3.25rem] items-center gap-x-3 text-sm">
            <span aria-hidden className="size-3 rounded-full" style={{ background: TYPE_COLORS[i % TYPE_COLORS.length] }} />
            <span className="truncate font-medium text-[#14122B]">{s.name}</span>
            <span className="whitespace-nowrap font-bold text-[#14122B]">{formatNaira(s.value)}</span>
            <span className="text-right text-[#4A4862]">{s.pct}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
