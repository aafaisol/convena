"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import type { OrderTrendPoint } from "@/lib/admin-orders-data";
import { smoothPath } from "@/components/dashboard/performance-chart";

const HEIGHT = 300;
const M = { top: 20, right: 64, bottom: 30, left: 62 };
const LINE = "#6A12B8";
const BAR = "#DCC6FB";

/** 1, 2, 2.5, 4 or 5 times a power of ten. */
const STEPS = [1, 2, 2.5, 4, 5, 10];
function stepFor(max: number, intervals: number) {
  const rough = max / intervals;
  const pow = 10 ** Math.floor(Math.log10(rough));
  return STEPS.map((s) => s * pow).find((s) => s >= rough)!;
}

const compactMoney = (v: number) => (v >= 1_000_000 ? `${+(v / 1_000_000).toFixed(1)}M` : v >= 1_000 ? `${+(v / 1_000).toFixed(0)}K` : String(v));
const compactCount = (v: number) => v.toLocaleString("en-US");

/** Revenue as bars (right axis) with orders as a line (left axis), sharing one set of gridlines. */
export function OrderTrendChart({ data }: { data: OrderTrendPoint[] }) {
  const box = useRef<HTMLDivElement>(null);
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
    const maxO = Math.max(...data.map((p) => p.orders));
    const maxR = Math.max(...data.map((p) => p.revenue));
    const intervals = 5;
    const stepO = stepFor(maxO, intervals);
    const stepR = stepFor(maxR, intervals);
    const topO = stepO * intervals;
    const topR = stepR * intervals;
    const innerW = width - M.left - M.right;
    const innerH = HEIGHT - M.top - M.bottom;
    const slot = innerW / data.length;
    const x = (i: number) => M.left + slot * (i + 0.5);
    const yO = (v: number) => M.top + innerH - (v / topO) * innerH;
    const yR = (v: number) => M.top + innerH - (v / topR) * innerH;
    const line = data.map((p, i) => ({ x: x(i), y: yO(p.orders) }));
    const ticks = Array.from({ length: intervals + 1 }, (_, k) => k);
    const labelCount = width < 520 ? 4 : 9;
    const every = Math.max(1, Math.round(last / (labelCount - 1)));
    const marks = data.map((_, i) => i).filter((i) => (last - i) % every === 0);
    return { line, yO, yR, stepO, stepR, ticks, marks, base: yO(0), slot, x };
  }, [data, width, last]);

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const px = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const i = Math.min(last, Math.max(0, Math.floor((px - M.left) / g.slot)));
    setPicked(i);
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

  const pt = g.line[active];
  const tipLeft = Math.min(Math.max(pt.x, 82), width - 82);
  const barW = Math.max(3, Math.min(22, g.slot * 0.62));

  return (
    <div>
      <div
        ref={box}
        tabIndex={0}
        role="group"
        aria-label="Chart of orders (line) and revenue (bars) over time. Use the left and right arrow keys to move between days."
        onPointerMove={onPointerMove}
        onPointerLeave={() => setPicked(null)}
        onKeyDown={onKeyDown}
        onBlur={() => setPicked(null)}
        className="relative touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
        style={{ height: HEIGHT }}
      >
        <svg width={width} height={HEIGHT} aria-hidden className="block max-w-full">
          {g.ticks.map((k) => {
            const yy = g.yO(k * g.stepO);
            return (
              <g key={k}>
                <line x1={M.left} x2={width - M.right} y1={yy} y2={yy} stroke="#E4DAF6" strokeDasharray={k === 0 ? undefined : "3 4"} />
                <text x={M.left - 8} y={yy + 4} textAnchor="end" fontSize="11" fill="#5B5B70">
                  {compactCount(k * g.stepO)}
                </text>
                <text x={width - M.right + 8} y={yy + 4} fontSize="11" fill="#5B5B70">
                  {compactMoney(k * g.stepR)}
                </text>
              </g>
            );
          })}
          <text transform={`translate(12 ${M.top + (HEIGHT - M.top - M.bottom) / 2}) rotate(-90)`} textAnchor="middle" fontSize="11" fill="#5B5B70">
            Orders
          </text>
          <text transform={`translate(${width - 10} ${M.top + (HEIGHT - M.top - M.bottom) / 2}) rotate(90)`} textAnchor="middle" fontSize="11" fill="#5B5B70">
            Revenue (₦)
          </text>
          {data.map((p, i) => (
            <rect key={i} x={g.x(i) - barW / 2} y={g.yR(p.revenue)} width={barW} height={g.base - g.yR(p.revenue)} rx={Math.min(3, barW / 2)} fill={i === active ? "#B98BF5" : BAR} />
          ))}
          {g.marks.map((i) => (
            <text key={i} x={g.x(i)} y={HEIGHT - 8} textAnchor={i === 0 ? "start" : i === last ? "end" : "middle"} fontSize="11" fill="#5B5B70">
              {data[i].label}
            </text>
          ))}
          <path d={smoothPath(g.line)} fill="none" stroke={LINE} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {g.marks.map((i) => (
            <circle key={i} cx={g.line[i].x} cy={g.line[i].y} r="3.5" fill="#fff" stroke={LINE} strokeWidth="2" />
          ))}
          <circle cx={pt.x} cy={pt.y} r="6" fill="#fff" stroke={LINE} strokeWidth="3" />
        </svg>
        <div
          aria-hidden
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-[#14122B] px-3 py-2 text-xs text-white shadow-lg"
          style={{ left: tipLeft, top: Math.max(pt.y - 14, 70) }}
        >
          <span className="block text-white/70">{data[active].label}</span>
          <span className="flex items-center gap-1.5 font-bold">
            <span className="size-2 rounded-full" style={{ background: "#A66BFF" }} />
            {data[active].orders.toLocaleString("en-US")} orders
          </span>
          <span className="flex items-center gap-1.5 font-bold">
            <span className="size-2 rounded-full" style={{ background: "#DCC6FB" }} />₦{data[active].revenue.toLocaleString("en-US")}
          </span>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {data[active].label}: {data[active].orders} orders, revenue ₦{data[active].revenue}
      </p>
      <table className="sr-only">
        <caption>Daily orders and revenue</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Orders</th>
            <th scope="col">Revenue (naira)</th>
          </tr>
        </thead>
        <tbody>
          {data.map((p, i) => (
            <tr key={i}>
              <th scope="row">{p.label}</th>
              <td>{p.orders}</td>
              <td>{p.revenue}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
