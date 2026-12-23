"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import type { ActivityPoint } from "@/lib/admin-data";
import { smoothPath } from "@/components/dashboard/performance-chart";

const HEIGHT = 300;
const M = { top: 20, right: 18, bottom: 30, left: 48 };
const TICKET = "#6A12B8";
const ORDER = "#C084FC";

/** 1, 2 or 5 times a power of ten, so the axis lands on round numbers. */
function niceStep(max: number) {
  const rough = max / 4;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const n = rough / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
}

function axisLabel(v: number) {
  return v >= 1000 ? `${v / 1000}K` : String(v);
}

export function ActivityChart({ data, ticketsOnly = false }: { data: ActivityPoint[]; ticketsOnly?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [picked, setPicked] = useState<number | null>(null);
  const last = data.length - 1;
  const active = picked !== null && picked <= last ? picked : last;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(260, Math.round(entry.contentRect.width))));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const g = useMemo(() => {
    // At least 4, so an empty or all-zero period still gets a sensible axis (0 to 4) instead of NaN positions.
    const max = Math.max(4, ...data.map((p) => (ticketsOnly ? p.tickets : Math.max(p.tickets, p.orders))));
    const step = niceStep(max);
    const top = Math.ceil(max / step) * step;
    const innerW = width - M.left - M.right;
    const innerH = HEIGHT - M.top - M.bottom;
    const x = (i: number) => M.left + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
    const y = (v: number) => M.top + innerH - (v / top) * innerH;
    const tickets = data.map((p, i) => ({ x: x(i), y: y(p.tickets) }));
    const orders = data.map((p, i) => ({ x: x(i), y: y(p.orders) }));
    const ticks = Array.from({ length: top / step + 1 }, (_, k) => k * step);
    const labelCount = width < 480 ? 4 : 9;
    const every = Math.max(1, Math.round(last / (labelCount - 1)));
    const marks = data.map((_, i) => i).filter((i) => (last - i) % every === 0);
    return { y, tickets, orders, ticks, marks, base: y(0) };
  }, [data, width, last]);

  if (data.length === 0) return <p className="grid h-[300px] place-items-center text-sm text-[#5B5B70]">No activity in this period yet.</p>;

  const tLine = smoothPath(g.tickets);
  const oLine = smoothPath(g.orders);
  const area = `${tLine}L${g.tickets[last].x},${g.base}L${g.tickets[0].x},${g.base}Z`;
  const pt = g.tickets[active];

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const px = event.clientX - event.currentTarget.getBoundingClientRect().left;
    let best = 0;
    g.tickets.forEach((p, i) => {
      if (Math.abs(p.x - px) < Math.abs(g.tickets[best].x - px)) best = i;
    });
    setPicked(best);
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

  const tipLeft = Math.min(Math.max(pt.x, 70), width - 70);

  return (
    <div>
      <div
        ref={box}
        tabIndex={0}
        role="group"
        aria-label={`Line chart of ${ticketsOnly ? "ticket sales" : "ticket sales and orders"} over time. Use the left and right arrow keys to move between days.`}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setPicked(null)}
        onKeyDown={onKeyDown}
        onBlur={() => setPicked(null)}
        className="relative touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
        style={{ height: HEIGHT }}
      >
        <svg width={width} height={HEIGHT} aria-hidden className="block max-w-full">
          <defs>
            <linearGradient id="admin-act-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={TICKET} stopOpacity="0.22" />
              <stop offset="100%" stopColor={TICKET} stopOpacity="0" />
            </linearGradient>
          </defs>
          {g.ticks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={width - M.right} y1={g.y(t)} y2={g.y(t)} stroke="#E4DAF6" strokeDasharray={t === 0 ? undefined : "3 4"} />
              <text x={M.left - 10} y={g.y(t) + 4} textAnchor="end" fontSize="11" fill="#5B5B70">
                {axisLabel(t)}
              </text>
            </g>
          ))}
          {g.marks.map((i) => (
            <text key={i} x={g.tickets[i].x} y={HEIGHT - 8} textAnchor={i === 0 ? "start" : i === last ? "end" : "middle"} fontSize="11" fill="#5B5B70">
              {data[i].label}
            </text>
          ))}
          <path d={area} fill="url(#admin-act-fill)" />
          {!ticketsOnly && <path d={oLine} fill="none" stroke={ORDER} strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />}
          <path d={tLine} fill="none" stroke={TICKET} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {g.marks.map((i) => (
            <g key={i}>
              {!ticketsOnly && <circle cx={g.orders[i].x} cy={g.orders[i].y} r="3.5" fill="#fff" stroke={ORDER} strokeWidth="2" />}
              <circle cx={g.tickets[i].x} cy={g.tickets[i].y} r="3.5" fill="#fff" stroke={TICKET} strokeWidth="2" />
            </g>
          ))}
          <line x1={pt.x} x2={pt.x} y1={pt.y} y2={g.base} stroke={TICKET} strokeOpacity="0.35" strokeDasharray="3 3" />
          {!ticketsOnly && <circle cx={g.orders[active].x} cy={g.orders[active].y} r="5" fill="#fff" stroke={ORDER} strokeWidth="3" />}
          <circle cx={pt.x} cy={pt.y} r="6" fill="#fff" stroke={TICKET} strokeWidth="3" />
        </svg>
        <div
          aria-hidden
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-[#14122B] px-3 py-2 text-xs text-white shadow-lg"
          style={{ left: tipLeft, top: Math.max(pt.y - 14, 56) }}
        >
          <span className="block text-white/70">{data[active].label}</span>
          <span className="flex items-center gap-1.5 font-bold">
            <span className="size-2 rounded-full" style={{ background: "#A66BFF" }} />
            {data[active].tickets.toLocaleString("en-US")} tickets
          </span>
          {!ticketsOnly && (
            <span className="flex items-center gap-1.5 font-bold">
              <span className="size-2 rounded-full" style={{ background: ORDER }} />
              {data[active].orders.toLocaleString("en-US")} orders
            </span>
          )}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {data[active].label}: {data[active].tickets} tickets sold{ticketsOnly ? "" : `, ${data[active].orders} orders`}
      </p>
      <table className="sr-only">
        <caption>{ticketsOnly ? "Daily ticket sales" : "Daily ticket sales and orders"}</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Ticket sales</th>
            {!ticketsOnly && <th scope="col">Orders</th>}
          </tr>
        </thead>
        <tbody>
          {data.map((p, i) => (
            <tr key={i}>
              <th scope="row">{p.label}</th>
              <td>{p.tickets}</td>
              {!ticketsOnly && <td>{p.orders}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
