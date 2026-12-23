import type { TicketType } from "./dashboard-data";

/* Types and sums for the Tickets > Sales & Orders view. The orders themselves come from Supabase (see lib/dashboard-queries.ts). */

export type SaleStatus = "Paid" | "Pending" | "Refunded";

export type SaleOrder = {
  id: string;
  buyer: string;
  email: string;
  ticketType: string;
  quantity: number;
  /** Naira */
  amount: number;
  /** "YYYY-MM-DDTHH:mm", Lagos time */
  placedAt: string;
  status: SaleStatus;
};

const DAY = 86_400_000;
export const HISTORY_DAYS = 30;

const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const dayMs = (isoDay: string) => Date.parse(`${isoDay}T00:00:00Z`);

/* ---------- Numbers for the cards and charts ---------- */

const dayFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
export const dayShort = (isoDay: string) => dayFmt.format(new Date(`${isoDay}T00:00:00Z`));

export type DayPoint = { day: string; label: string; value: number };

/** Paid sales per day for the last `days` days, ending today. */
export function dailySales(orders: SaleOrder[], days: number, todayIso: string): DayPoint[] {
  const today = dayMs(todayIso);
  const totals = new Map<string, number>();
  for (const o of orders) if (o.status === "Paid") totals.set(o.placedAt.slice(0, 10), (totals.get(o.placedAt.slice(0, 10)) ?? 0) + o.amount);
  return Array.from({ length: days }, (_, i) => {
    const day = iso(today - (days - 1 - i) * DAY);
    return { day, label: dayShort(day), value: totals.get(day) ?? 0 };
  });
}

/** Orders placed in the window [today - (offset + 7) + 1, today - offset]. */
function inWindow(orders: SaleOrder[], offset: number, today: number) {
  const to = iso(today - offset * DAY);
  const from = iso(today - (offset + 6) * DAY);
  return orders.filter((o) => {
    const d = o.placedAt.slice(0, 10);
    return d >= from && d <= to;
  });
}

export type Trend = { pct: number | null; direction: "up" | "down" | "flat" };

function trend(current: number, previous: number): Trend {
  if (previous === 0) return { pct: null, direction: current > 0 ? "up" : "flat" };
  const pct = Math.round(((current - previous) / previous) * 1000) / 10;
  return { pct, direction: pct > 0 ? "up" : pct < 0 ? "down" : "flat" };
}

export function salesStats(orders: SaleOrder[], types: TicketType[], todayIso: string) {
  const today = dayMs(todayIso);
  const paid = orders.filter((o) => o.status === "Paid");
  const sum = (list: SaleOrder[]) => list.reduce((n, o) => n + o.amount, 0);
  const buyers = (list: SaleOrder[]) => new Set(list.map((o) => o.email)).size;
  const now = inWindow(orders, 0, today);
  const before = inWindow(orders, 7, today);
  const nowPaid = now.filter((o) => o.status === "Paid");
  const beforePaid = before.filter((o) => o.status === "Paid");
  const capacity = types.reduce((n, t) => n + t.quantity, 0);
  const sold = paid.reduce((n, o) => n + o.quantity, 0);
  return {
    totalSales: sum(paid),
    sold,
    capacity,
    soldPct: capacity ? Math.round((sold / capacity) * 1000) / 10 : 0,
    orders: orders.length,
    buyers: buyers(orders),
    salesTrend: trend(sum(nowPaid), sum(beforePaid)),
    ordersTrend: trend(now.length, before.length),
    buyersTrend: trend(buyers(now), buyers(before)),
  };
}

export function salesByType(orders: SaleOrder[], types: TicketType[]) {
  const paid = orders.filter((o) => o.status === "Paid");
  const total = paid.reduce((n, o) => n + o.amount, 0);
  return types.map((t) => {
    const value = paid.filter((o) => o.ticketType === t.name).reduce((n, o) => n + o.amount, 0);
    return { name: t.name, value, pct: total ? Math.round((value / total) * 1000) / 10 : 0 };
  });
}

/** ₦2.95M, ₦300K, ₦950 */
export function compactNaira(n: number) {
  if (n >= 1_000_000) return `\u20A6${(Math.round(n / 10_000) / 100).toString()}M`;
  if (n >= 1_000) return `\u20A6${(Math.round(n / 100) / 10).toString()}K`;
  return `\u20A6${n}`;
}
