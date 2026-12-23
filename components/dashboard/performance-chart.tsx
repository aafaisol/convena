"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import type { SeriesPoint } from "@/lib/dashboard-data";

const HEIGHT = 280;
const M = { top: 20, right: 16, bottom: 30, left: 44 };

/** Monotone cubic (Fritsch–Carlson) so the line is smooth and never overshoots the data. */
export function smoothPath(pts: { x: number; y: number }[]) {
  const n = pts.length;
  if (n < 2) return "";
  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1].x - pts[i].x);
    slope.push((pts[i + 1].y - pts[i].y) / dx[i]);
  }
  const m = [slope[0]];
  for (let i = 1; i < n - 1; i++) m.push(slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2);
  m.push(slope[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / slope[i];
    const b = m[i + 1] / slope[i];
    const h = Math.hypot(a, b);
    if (h > 3) {
      m[i] = (3 * a * slope[i]) / h;
      m[i + 1] = (3 * b * slope[i]) / h;
    }
  }
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < n - 1; i++) {
    const c = dx[i] / 3;
    d += `C${pts[i].x + c},${pts[i].y + m[i] * c} ${pts[i + 1].x - c},${pts[i + 1].y - m[i + 1] * c} ${pts[i + 1].x},${pts[i + 1].y}`;
  }
  return d;
}

export function PerformanceChart({ data, unit }: { data: SeriesPoint[]; unit: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const peak = useMemo(() => data.reduce((best, p, i) => (p.value > data[best].value ? i : best), 0), [data]);
  const [picked, setPicked] = useState<number | null>(null);
  const active = picked !== null && picked < data.length ? picked : peak;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(260, Math.round(entry.contentRect.width))));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const geometry = useMemo(() => {
    const max = Math.max(...data.map((p) => p.value));
    const step = max > 600 ? 200 : max > 300 ? 100 : 50;
    const top = Math.ceil(max / step) * step;
    const innerW = width - M.left - M.right;
    const innerH = HEIGHT - M.top - M.bottom;
    const x = (i: number) => M.left + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
    const y = (v: number) => M.top + innerH - (v / top) * innerH;
    const pts = data.map((p, i) => ({ x: x(i), y: y(p.value) }));
    const ticks = Array.from({ length: top / step + 1 }, (_, k) => k * step);
    const labelCount = width < 420 ? 4 : 7;
    const every = Math.max(1, Math.round((data.length - 1) / (labelCount - 1)));
    const xLabels = data.map((_, i) => i).filter((i) => (data.length - 1 - i) % every === 0);
    return { y, pts, ticks, xLabels, base: y(0) };
  }, [data, width]);

  const line = smoothPath(geometry.pts);
  const area = `${line}L${geometry.pts[geometry.pts.length - 1].x},${geometry.base}L${geometry.pts[0].x},${geometry.base}Z`;
  const point = geometry.pts[active];

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - rect.left;
    let best = 0;
    geometry.pts.forEach((p, i) => {
      if (Math.abs(p.x - px) < Math.abs(geometry.pts[best].x - px)) best = i;
    });
    setPicked(best);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const last = data.length - 1;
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

  const tipLeft = Math.min(Math.max(point.x, 56), width - 56);

  return (
    <div>
      <div
        ref={box}
        tabIndex={0}
        role="group"
        aria-label={`Line chart of ${unit} over time. Use the left and right arrow keys to move between days.`}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setPicked(null)}
        onKeyDown={onKeyDown}
        onBlur={() => setPicked(null)}
        className="relative touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
        style={{ height: HEIGHT }}
      >
        <svg width={width} height={HEIGHT} aria-hidden className="block">
          <defs>
            <linearGradient id="perf-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6D28F2" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#6D28F2" stopOpacity="0" />
            </linearGradient>
          </defs>
          {geometry.ticks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={width - M.right} y1={geometry.y(t)} y2={geometry.y(t)} stroke="#E4DAF6" strokeDasharray={t === 0 ? undefined : "3 4"} />
              <text x={M.left - 10} y={geometry.y(t) + 4} textAnchor="end" fontSize="11" fill="#5B5B70">
                {t}
              </text>
            </g>
          ))}
          {geometry.xLabels.map((i) => (
            <text key={i} x={geometry.pts[i].x} y={HEIGHT - 8} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} fontSize="11" fill="#5B5B70">
              {data[i].label}
            </text>
          ))}
          <path d={area} fill="url(#perf-fill)" />
          <path d={line} fill="none" stroke="#6D28F2" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <line x1={point.x} x2={point.x} y1={point.y} y2={geometry.base} stroke="#6D28F2" strokeOpacity="0.35" strokeDasharray="3 3" />
          <circle cx={point.x} cy={point.y} r="6" fill="#fff" stroke="#6D28F2" strokeWidth="3" />
        </svg>
        <div
          aria-hidden
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-[#14122B] px-3 py-1.5 text-center text-xs text-white shadow-lg"
          style={{ left: tipLeft, top: Math.max(point.y - 14, 34) }}
        >
          <span className="block text-white/70">{data[active].label}</span>
          <span className="font-bold">
            {data[active].value.toLocaleString("en-US")} {unit}
          </span>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {data[active].label}: {data[active].value} {unit}
      </p>
      <table className="sr-only">
        <caption>Daily {unit}</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">{unit}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((p) => (
            <tr key={p.label}>
              <th scope="row">{p.label}</th>
              <td>{p.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
