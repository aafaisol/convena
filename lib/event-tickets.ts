import "server-only";

import { connection } from "next/server";
import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type EventTicketType = {
  id: string;
  name: string;
  description: string;
  category: string | null;
  /** Naira */
  price: number;
  /** null = unlimited */
  quantity: number | null;
  sold: number;
  revenue: number;
  status: "On Sale" | "Sold Out" | "Paused" | "Draft";
};

export type SalesDay = { label: string; tickets: number; /** running total, naira */ revenue: number };

export type EventTicketDetails = {
  slug: string;
  title: string;
  banner: string | null;
  /** Raw database status */
  status: string;
  statusLabel: string;
  /** The public page works (published, ongoing or completed) */
  isPublic: boolean;
  dateLabel: string;
  timeLabel: string;
  place: string;
  timezone: string;
  types: EventTicketType[];
  totals: { tickets: number | null; sold: number; revenue: number; sellThrough: number | null };
  settings: {
    /** At least one ticket type is selling */
    salesOn: boolean;
    /** There is something to switch on or off */
    canToggle: boolean;
    periodLabel: string;
    period: { startDate: string; startTime: string; endDate: string; endTime: string };
    maxPerOrder: number;
    maxPerOrderLabel: string;
  };
  chart: SalesDay[];
};

const CATEGORY_LABEL: Record<string, string> = { general: "General", vip: "VIP", student: "Student", "early-bird": "Early bird", group: "Group" };
const STATUS_LABEL: Record<string, string> = { published: "Published", ongoing: "Ongoing", completed: "Completed", draft: "Draft", pending_review: "In review", cancelled: "Cancelled" };

const safeZone = (tz: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return tz;
  } catch {
    return "Africa/Lagos";
  }
};
const ymd = (d: Date | string, tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(d));
const hm = (d: Date | string, tz: string) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(d));

export async function getEventTicketDetails(slug: string): Promise<EventTicketDetails> {
  await connection();
  const supabase = await createClient();
  const { data: ev } = await supabase
    .from("events")
    .select(
      "id, slug, title, banner_url, status, format, venue_name, city, starts_at, ends_at, timezone, ticket_types(id, name, description, category, price_kobo, quantity, unlimited, status, sales_start, sales_end, max_per_order, sort_order, created_at)",
    )
    .eq("slug", slug)
    .maybeSingle();
  if (!ev) notFound();
  // Published events are readable by everyone, so check this one really belongs to the signed-in organizer.
  const { data: mine } = await supabase.rpc("can_manage_event", { p_event_id: ev.id });
  if (!mine) notFound();

  const tz = safeZone(ev.timezone);
  const { data: orders } = await supabase
    .from("orders")
    .select("subtotal_kobo, paid_at, created_at, order_items(ticket_type_id, quantity, unit_price_kobo)")
    .eq("event_id", ev.id)
    .in("status", ["paid", "partially_refunded"])
    .limit(5000);

  const soldBy = new Map<string, number>();
  const revBy = new Map<string, number>();
  let revenue = 0;
  for (const o of orders ?? []) {
    revenue += Number(o.subtotal_kobo) / 100;
    for (const i of (o.order_items ?? []) as { ticket_type_id: string; quantity: number; unit_price_kobo: number }[]) {
      soldBy.set(i.ticket_type_id, (soldBy.get(i.ticket_type_id) ?? 0) + i.quantity);
      revBy.set(i.ticket_type_id, (revBy.get(i.ticket_type_id) ?? 0) + (i.quantity * Number(i.unit_price_kobo)) / 100);
    }
  }

  const rows = [...(ev.ticket_types ?? [])].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || String(a.created_at).localeCompare(String(b.created_at)));
  const types: EventTicketType[] = rows.map((t) => {
    const sold = soldBy.get(t.id) ?? 0;
    const status: EventTicketType["status"] = t.status === "hidden" ? "Draft" : t.status === "paused" ? "Paused" : !t.unlimited && sold >= t.quantity ? "Sold Out" : "On Sale";
    return {
      id: t.id,
      name: t.name,
      description: t.description ?? "",
      category: t.category ? (CATEGORY_LABEL[t.category] ?? null) : null,
      price: Number(t.price_kobo) / 100,
      quantity: t.unlimited ? null : t.quantity,
      sold,
      revenue: revBy.get(t.id) ?? 0,
      status,
    };
  });

  const live = types.filter((t) => t.status !== "Draft");
  const limited = live.filter((t) => t.quantity !== null);
  const anyUnlimited = live.some((t) => t.quantity === null);
  const total = limited.reduce((n, t) => n + (t.quantity ?? 0), 0);
  const sold = types.reduce((n, t) => n + t.sold, 0);

  // Sales window and per-order limit across the event's ticket types
  const active = rows.filter((t) => t.status !== "hidden");
  const starts = active.map((t) => t.sales_start).filter(Boolean) as string[];
  const ends = active.map((t) => t.sales_end).filter(Boolean) as string[];
  const first = starts.length ? starts.reduce((a, b) => (a < b ? a : b)) : null;
  const last = ends.length ? ends.reduce((a, b) => (a > b ? a : b)) : null;
  const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: tz });
  const periodLabel = first && last ? `${day.format(new Date(first))} \u2013 ${day.format(new Date(last))}` : last ? `Until ${day.format(new Date(last))}` : first ? `From ${day.format(new Date(first))}` : "Until the event";
  const endFallback = ev.ends_at ?? ev.starts_at;
  const maxPer = active.length ? Math.max(...active.map((t) => Number(t.max_per_order))) : 10;
  const minPer = active.length ? Math.min(...active.map((t) => Number(t.max_per_order))) : 10;

  // Daily sales for the chart: the last 30 days up to today (or the event day, once it is over)
  const today = ymd(new Date(), tz);
  const eventDay = ymd(ev.ends_at ?? ev.starts_at, tz);
  const endDay = eventDay < today ? eventDay : today;
  const days: string[] = [];
  for (let i = 29; i >= 0; i--) days.push(new Date(Date.parse(`${endDay}T12:00:00Z`) - i * 86_400_000).toISOString().slice(0, 10));
  const perDay = new Map(days.map((d) => [d, { tickets: 0, revenue: 0 }]));
  let before = 0;
  for (const o of orders ?? []) {
    const d = ymd(o.paid_at ?? o.created_at, tz);
    const qty = ((o.order_items ?? []) as { quantity: number }[]).reduce((n, i) => n + i.quantity, 0);
    const bucket = perDay.get(d);
    if (bucket) {
      bucket.tickets += qty;
      bucket.revenue += Number(o.subtotal_kobo) / 100;
    } else if (d < days[0]) before += Number(o.subtotal_kobo) / 100;
  }
  const label = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  let running = before;
  const chart: SalesDay[] = days.map((d) => {
    const b = perDay.get(d)!;
    running += b.revenue;
    return { label: label.format(new Date(`${d}T12:00:00Z`)), tickets: b.tickets, revenue: running };
  });

  const timeFmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: tz });
  const dateFmt = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: tz });
  return {
    slug: ev.slug,
    title: ev.title,
    banner: ev.banner_url,
    status: ev.status,
    statusLabel: STATUS_LABEL[ev.status] ?? ev.status,
    isPublic: ["published", "ongoing", "completed"].includes(ev.status),
    dateLabel: dateFmt.format(new Date(ev.starts_at)),
    timeLabel: ev.ends_at ? `${timeFmt.format(new Date(ev.starts_at))} \u2013 ${timeFmt.format(new Date(ev.ends_at))}` : timeFmt.format(new Date(ev.starts_at)),
    place: ev.format === "online" ? "Online event" : [ev.venue_name, ev.city].filter(Boolean).join(", ") || "Venue to be announced",
    timezone: tz,
    types,
    totals: { tickets: anyUnlimited ? null : total, sold, revenue, sellThrough: anyUnlimited || total === 0 ? null : Math.round((limited.reduce((n, t) => n + Math.min(t.sold, t.quantity ?? 0), 0) / total) * 1000) / 10 },
    settings: {
      salesOn: rows.some((t) => t.status === "active"),
      canToggle: rows.some((t) => t.status === "active" || t.status === "paused"),
      periodLabel,
      period: {
        startDate: first ? ymd(first, tz) : "",
        startTime: first ? hm(first, tz) : "00:00",
        endDate: ymd(last ?? endFallback, tz),
        endTime: hm(last ?? endFallback, tz),
      },
      maxPerOrder: maxPer,
      maxPerOrderLabel: maxPer === minPer ? `Max ${maxPer} ticket${maxPer === 1 ? "" : "s"} per order` : `Up to ${maxPer} tickets per order`,
    },
    chart,
  };
}
