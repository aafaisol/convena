import type { Attendee, DashboardEvent, Order, RangeKey } from "@/lib/dashboard-data";

/* Real analytics: everything here is worked out from the organizer's own orders, tickets and check-ins. */

export type Bucket = { label: string; longLabel: string; revenue: number; tickets: number };
export type Delta = number | null; // percent change vs the previous period, null when there is nothing to compare

export type Analytics = {
  tickets: number;
  revenue: number;
  attendees: number;
  /** Whole percent, or null when no ticket has been issued yet */
  checkInRate: number | null;
  deltas: { tickets: Delta; revenue: Delta; attendees: Delta };
  buckets: Bucket[];
  topEvents: { slug: string; title: string; category: DashboardEvent["category"]; revenue: number; sold: number; rate: number | null }[];
  ticketMix: { key: string; label: string; share: number }[];
  unique: { attendees: number; avgTicketsPerBuyer: number };
  hasSales: boolean;
};

export type AnalyticsInput = {
  today: string; // "YYYY-MM-DD" in Lagos
  events: DashboardEvent[];
  orders: Order[];
  attendees: Attendee[];
};

const DAY = 86_400_000;
const BUCKET_DAYS: Record<RangeKey, number> = { "7": 1, "30": 3, "90": 9 };
const pct = (cur: number, prev: number): Delta => (prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null);
const dayNum = (ymd: string) => Math.floor(Date.UTC(+ymd.slice(0, 4), +ymd.slice(5, 7) - 1, +ymd.slice(8, 10)) / DAY);
const fmt = (n: number, year: boolean) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", ...(year ? { year: "numeric" } : {}), timeZone: "UTC" }).format(new Date(n * DAY));

export function computeAnalytics(range: RangeKey, slug: string, d: AnalyticsInput): Analytics {
  const days = Number(range);
  const today = dayNum(d.today);
  const from = today - days + 1;
  const prevFrom = from - days;

  const paid = d.orders.filter((o) => o.status === "Completed" && (slug === "all" || o.eventSlug === slug));
  const inRange = (o: Order, a: number, b: number) => {
    const n = dayNum(o.placedAt.slice(0, 10));
    return n >= a && n <= b;
  };
  const cur = paid.filter((o) => inRange(o, from, today));
  const prev = paid.filter((o) => inRange(o, prevFrom, from - 1));
  const sumQ = (os: Order[]) => os.reduce((n, o) => n + o.quantity, 0);
  const sumA = (os: Order[]) => os.reduce((n, o) => n + o.amount, 0);

  const tickets = sumQ(cur);
  const revenue = sumA(cur);

  // Attendees = tickets issued on orders placed in the period. Check-in rate covers every ticket of the chosen event(s).
  const orderIds = new Set(cur.map((o) => o.id));
  const prevIds = new Set(prev.map((o) => o.id));
  const scope = d.attendees.filter((a) => slug === "all" || a.eventSlug === slug);
  const attendees = scope.filter((a) => orderIds.has(a.orderId)).length;
  const prevAttendees = scope.filter((a) => prevIds.has(a.orderId)).length;
  const checkInRate = scope.length ? Math.round((scope.filter((a) => a.checkedInAt).length / scope.length) * 100) : null;

  const buyers = new Set(cur.map((o) => o.email.toLowerCase()));
  const unique = {
    attendees: new Set(scope.filter((a) => orderIds.has(a.orderId)).map((a) => (a.email || a.id).toLowerCase())).size,
    avgTicketsPerBuyer: buyers.size ? tickets / buyers.size : 0,
  };

  const size = BUCKET_DAYS[range];
  const buckets: Bucket[] = [];
  for (let start = from; start <= today; start += size) {
    const end = Math.min(today, start + size - 1);
    const inB = cur.filter((o) => inRange(o, start, end));
    buckets.push({
      label: fmt(start, false),
      longLabel: size === 1 ? fmt(start, true) : `${fmt(start, false)} \u2013 ${fmt(end, true)}`,
      tickets: sumQ(inB),
      revenue: sumA(inB),
    });
  }

  // Top events: ticket revenue in the period.
  const bySlug = new Map<string, { revenue: number; sold: number }>();
  for (const o of cur) {
    const e = bySlug.get(o.eventSlug) ?? { revenue: 0, sold: 0 };
    e.revenue += o.amount;
    e.sold += o.quantity;
    bySlug.set(o.eventSlug, e);
  }
  const topEvents = [...bySlug.entries()]
    .map(([s, v]) => {
      const e = d.events.find((x) => x.slug === s);
      return e
        ? { slug: s, title: e.title, category: e.category, revenue: v.revenue, sold: v.sold, rate: e.capacity > 0 ? Math.min(100, Math.round((e.sold / e.capacity) * 100)) : null }
        : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, slug === "all" ? 3 : 1);

  // Ticket mix: real ticket types, tickets sold in the period (top 3, the rest as "Others").
  const byType = new Map<string, number>();
  for (const o of cur) {
    byType.set(o.ticketType, (byType.get(o.ticketType) ?? 0) + o.quantity);
  }
  const sorted = [...byType.entries()].sort((a, b) => b[1] - a[1]);
  const head = sorted.slice(0, 3);
  const rest = sorted.slice(3).reduce((n, [, v]) => n + v, 0);
  const parts = [...head.map(([label, v], i) => ({ key: `t${i}`, label, v })), ...(rest ? [{ key: "others", label: "Others", v: rest }] : [])];
  const total = parts.reduce((n, p) => n + p.v, 0);
  const raw = parts.map((p) => ({ key: p.key, label: p.label, share: total ? (p.v / total) * 100 : 0 }));
  const ticketMix = raw.map((r) => ({ ...r, share: Math.floor(r.share) }));
  let left = total ? 100 - ticketMix.reduce((n, r) => n + r.share, 0) : 0;
  [...raw.keys()]
    .sort((a, b) => (raw[b].share % 1) - (raw[a].share % 1))
    .forEach((i) => {
      if (left > 0) {
        ticketMix[i].share += 1;
        left -= 1;
      }
    });

  return {
    tickets,
    revenue,
    attendees,
    checkInRate,
    deltas: { tickets: pct(tickets, sumQ(prev)), revenue: pct(revenue, sumA(prev)), attendees: pct(attendees, prevAttendees) },
    buckets,
    topEvents,
    ticketMix,
    unique,
    hasSales: paid.length > 0,
  };
}

/** Tickets sold per day over the last `days` days (paid orders only), oldest first. */
export function dailyTicketSeries(orders: Order[], days: number, todayYmd: string): { label: string; value: number }[] {
  const today = dayNum(todayYmd);
  const counts = new Map<number, number>();
  for (const o of orders) {
    if (o.status !== "Completed") continue;
    const n = dayNum(o.placedAt.slice(0, 10));
    counts.set(n, (counts.get(n) ?? 0) + o.quantity);
  }
  return Array.from({ length: days }, (_, i) => {
    const n = today - days + 1 + i;
    return { label: fmt(n, false), value: counts.get(n) ?? 0 };
  });
}

/** Tickets and revenue from paid orders placed in the last `days` days. */
export function recentTotals(orders: Order[], days: number, todayYmd: string) {
  const today = dayNum(todayYmd);
  let tickets = 0;
  let revenue = 0;
  for (const o of orders) {
    if (o.status !== "Completed") continue;
    const n = dayNum(o.placedAt.slice(0, 10));
    if (n > today - days && n <= today) {
      tickets += o.quantity;
      revenue += o.amount;
    }
  }
  return { tickets, revenue };
}
