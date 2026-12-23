import { connection } from "next/server";
import "server-only";

import type { CheckInAttendee } from "@/lib/checkin-data";
import type {
  Attendee,
  BankAccount,
  DashboardEvent,
  EventCategory,
  EventStatus,
  Order,
  OrderStatus,
  Payout,
  PayoutStatus,
  TicketStatus,
  TicketType,
} from "@/lib/dashboard-data";
import type { SaleOrder } from "@/lib/sales-data";
import { createClient } from "@/lib/supabase/server";

/**
 * Everything the organizer's Events and Tickets pages show, read with the signed-in organizer's session.
 * Row-level security limits every query to their own events, so nothing here can reach another organizer's data.
 */
export type TicketEvent = { slug: string; venue: string; types: TicketType[] };

/** An ended event with sales that haven't been paid out yet (what one payout request settles). */
export type PayoutEvent = { slug: string; title: string; date: string; gross: number; fee: number; net: number; orders: number };

export type Finance = {
  /** Ticket sales, all time (paid orders) */
  revenue: number;
  /** What Convena keeps from them */
  fee: number;
  earnings: number;
  /** Ready to withdraw: ended events with unsettled paid orders */
  available: number;
  /** Requested, not yet paid */
  pending: number;
  paidOut: number;
  /** Convena's share of sales as a whole percent, or null before the first sale */
  feePercent: number | null;
};

export type DashboardData = {
  /** YYYY-MM-DD in Lagos */
  today: string;
  /** Not drafts */
  events: DashboardEvent[];
  drafts: DashboardEvent[];
  ticketEvents: TicketEvent[];
  salesBySlug: Record<string, SaleOrder[]>;
  attendeesBySlug: Record<string, CheckInAttendee[]>;
  orders: Order[];
  attendees: Attendee[];
  bankAccounts: BankAccount[];
  payouts: Payout[];
  payoutEvents: PayoutEvent[];
  finance: Finance;
};

const CATEGORY_GROUP: Record<string, EventCategory> = {
  "tech-innovation": "technology",
  "business-networking": "business",
  "education-workshops": "education",
  "music-concerts": "music",
  "sports-fitness": "sports",
  "faith-community": "community",
};

function parts(iso: string, timeZone: string, opts: Intl.DateTimeFormatOptions) {
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone, ...opts }).format(new Date(iso));
  } catch {
    return new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Lagos", ...opts }).format(new Date(iso));
  }
}
export function ymd(iso: string, timeZone: string) {
  const [m, d, y] = parts(iso, timeZone, { year: "numeric", month: "2-digit", day: "2-digit" }).split("/");
  return `${y}-${m}-${d}`;
}
export const clock = (iso: string, tz: string) => parts(iso, tz, { hour: "numeric", minute: "2-digit", hour12: true });
/** "YYYY-MM-DDTHH:mm" in Lagos time, which is how the sales and check-in views store times. */
export function lagosStamp(iso: string) {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso));
  const g = (t: string) => f.find((p) => p.type === t)!.value;
  return `${g("year")}-${g("month")}-${g("day")}T${g("hour")}:${g("minute")}`;
}

type Row = {
  id: string;
  slug: string;
  title: string;
  status: string;
  format: string;
  venue_name: string | null;
  is_online: boolean;
  starts_at: string | null;
  ends_at: string | null;
  timezone: string;
  attendee_limit: number | null;
  categories: { name: string; slug: string } | { name: string; slug: string }[] | null;
  ticket_types: {
    id: string;
    name: string;
    description: string | null;
    price_kobo: number;
    quantity: number;
    unlimited: boolean;
    status: string;
    category: string | null;
    sort_order: number;
    created_at: string;
  }[];
};

export async function getDashboardData(): Promise<DashboardData> {
  // Read at request time: "today" and every balance below change between requests.
  await connection();
  const supabase = await createClient();
  const now = new Date();
  const today = ymd(now.toISOString(), "Africa/Lagos");

  const [{ data: rows }, { data: tickets }, { data: orders }, { data: banks }, { data: payoutRows }] = await Promise.all([
    supabase
      .from("events")
      .select(
        "id, slug, title, status, format, venue_name, is_online, starts_at, ends_at, timezone, attendee_limit, categories(name, slug), ticket_types(id, name, description, price_kobo, quantity, unlimited, status, category, sort_order, created_at)",
      )
      .order("starts_at", { ascending: false })
      .limit(500)
      .returns<Row[]>(),
    supabase
      .from("tickets")
      .select("id, code, event_id, order_id, ticket_type_id, holder_name, holder_email, status, checked_in_at, created_at, orders(reference, buyer_name, buyer_email)")
      .in("status", ["valid", "used"])
      .order("created_at", { ascending: true })
      .limit(5000),
    supabase
      .from("orders")
      .select("id, reference, event_id, buyer_name, buyer_email, status, subtotal_kobo, fee_kobo, payout_id, created_at, order_items(quantity, ticket_types(name))")
      .order("created_at", { ascending: false })
      .limit(2000),
    supabase.from("organizer_bank_accounts").select("id, bank_name, account_number, account_name, status").order("created_at", { ascending: true }),
    supabase
      .from("payouts")
      .select("id, reference, event_id, bank_account_id, net_kobo, status, requested_at, paid_at")
      .order("requested_at", { ascending: false })
      .limit(200),
  ]);

  const soldByType = new Map<string, number>();
  const soldByEvent = new Map<string, number>();
  for (const t of tickets ?? []) {
    soldByType.set(t.ticket_type_id, (soldByType.get(t.ticket_type_id) ?? 0) + 1);
    soldByEvent.set(t.event_id, (soldByEvent.get(t.event_id) ?? 0) + 1);
  }
  const revenueByEvent = new Map<string, number>();
  for (const o of orders ?? []) {
    if (o.status === "paid" || o.status === "partially_refunded") {
      revenueByEvent.set(o.event_id, (revenueByEvent.get(o.event_id) ?? 0) + Number(o.subtotal_kobo) / 100);
    }
  }

  const events: DashboardEvent[] = [];
  const drafts: DashboardEvent[] = [];
  const ticketEvents: TicketEvent[] = [];
  const slugById = new Map<string, string>();
  const typeNameById = new Map<string, string>();

  for (const r of rows ?? []) {
    slugById.set(r.id, r.slug);
    const cat = Array.isArray(r.categories) ? r.categories[0] : r.categories;
    const start = r.starts_at ? new Date(r.starts_at).getTime() : Number.POSITIVE_INFINITY;
    const end = r.ends_at ? new Date(r.ends_at).getTime() : start + 6 * 3_600_000;
    let status: EventStatus;
    if (r.status === "draft") status = "Draft";
    else if (r.status === "pending_review") status = "In review";
    else if (r.status === "cancelled") status = "Cancelled";
    else if (r.status === "completed" || now.getTime() > end) status = "Completed";
    else if (now.getTime() >= start) status = "Ongoing";
    else status = "Upcoming";

    const types: TicketType[] = [...r.ticket_types]
      .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at))
      .map((t) => {
        typeNameById.set(t.id, t.name);
        const sold = soldByType.get(t.id) ?? 0;
        const tStatus: TicketStatus =
          t.status === "hidden" ? "Draft" : t.status === "paused" ? "Paused" : !t.unlimited && sold >= t.quantity ? "Sold out" : "Active";
        return {
          id: t.id,
          name: t.name,
          description: t.description ?? "",
          price: Number(t.price_kobo) / 100,
          quantity: t.unlimited ? Math.max(t.quantity, sold) : t.quantity,
          sold,
          status: tStatus,
          icon: !t.category || t.category === "general" ? "general" : "premium",
        };
      });

    const capacity = r.attendee_limit ?? types.reduce((n, t) => n + t.quantity, 0);
    const venue = r.format === "online" ? "Online" : (r.venue_name ?? "");
    const item: DashboardEvent = {
      slug: r.slug,
      title: r.title,
      category: CATEGORY_GROUP[cat?.slug ?? ""] ?? "community",
      categoryLabel: cat?.name ?? "Uncategorised",
      date: r.starts_at ? ymd(r.starts_at, r.timezone) : "",
      endDate: r.ends_at ? ymd(r.ends_at, r.timezone) : undefined,
      time: !r.starts_at ? "Time not set" : r.ends_at ? `${clock(r.starts_at, r.timezone)} \u2013 ${clock(r.ends_at, r.timezone)}` : clock(r.starts_at, r.timezone),
      sold: soldByEvent.get(r.id) ?? 0,
      capacity,
      revenue: revenueByEvent.get(r.id) ?? 0,
      status,
    };
    (status === "Draft" ? drafts : events).push(item);
    if (status !== "Completed" && status !== "Cancelled") ticketEvents.push({ slug: r.slug, venue, types });
  }

  const salesBySlug: Record<string, SaleOrder[]> = {};
  for (const o of orders ?? []) {
    const slug = slugById.get(o.event_id);
    if (!slug || o.status === "cancelled" || o.status === "failed") continue;
    const items = (o.order_items ?? []) as unknown as { quantity: number; ticket_types: { name: string } | { name: string }[] | null }[];
    const names = items.map((i) => (Array.isArray(i.ticket_types) ? i.ticket_types[0]?.name : i.ticket_types?.name)).filter(Boolean) as string[];
    (salesBySlug[slug] ??= []).push({
      id: o.reference,
      buyer: o.buyer_name,
      email: o.buyer_email,
      ticketType: names.length ? [...new Set(names)].join(", ") : "Ticket",
      quantity: items.reduce((n, i) => n + i.quantity, 0),
      amount: Number(o.subtotal_kobo) / 100,
      placedAt: lagosStamp(o.created_at),
      status: o.status === "pending" ? "Pending" : o.status === "refunded" ? "Refunded" : "Paid",
    });
  }

  const attendeesBySlug: Record<string, CheckInAttendee[]> = {};
  for (const t of tickets ?? []) {
    const slug = slugById.get(t.event_id);
    if (!slug) continue;
    const buyer = (Array.isArray(t.orders) ? t.orders[0] : t.orders) as { buyer_name: string; buyer_email: string } | null;
    (attendeesBySlug[slug] ??= []).push({
      id: t.id,
      code: t.code,
      name: t.holder_name || buyer?.buyer_name || "Guest",
      email: t.holder_email || buyer?.buyer_email || "",
      ticketType: typeNameById.get(t.ticket_type_id) ?? "Ticket",
      checkedInAt: t.checked_in_at ? lagosStamp(t.checked_in_at) : null,
    });
  }

  // ---- Orders page: every order, whatever its state ----
  const orderStatus = (st: string): OrderStatus => (st === "paid" || st === "partially_refunded" ? "Completed" : st === "pending" ? "Pending" : "Cancelled");
  const orderList: Order[] = [];
  for (const o of orders ?? []) {
    const slug = slugById.get(o.event_id);
    if (!slug) continue;
    const items = (o.order_items ?? []) as unknown as { quantity: number; ticket_types: { name: string } | { name: string }[] | null }[];
    const names = items.map((i) => (Array.isArray(i.ticket_types) ? i.ticket_types[0]?.name : i.ticket_types?.name)).filter(Boolean) as string[];
    orderList.push({
      id: o.reference,
      buyer: o.buyer_name,
      email: o.buyer_email,
      eventSlug: slug,
      ticketType: names.length ? [...new Set(names)].join(", ") : "Ticket",
      quantity: items.reduce((n, i) => n + i.quantity, 0),
      amount: Number(o.subtotal_kobo) / 100,
      fee: Number(o.fee_kobo) / 100,
      placedAt: lagosStamp(o.created_at),
      status: orderStatus(o.status),
    });
  }

  // ---- Attendees page: one row per issued ticket. Extra tickets on an order stay "Name (guest n)" until they are named. ----
  const attendeeList: Attendee[] = [];
  const seenOnOrder = new Map<string, number>();
  for (const t of tickets ?? []) {
    const slug = slugById.get(t.event_id);
    if (!slug) continue;
    const order = (Array.isArray(t.orders) ? t.orders[0] : t.orders) as { reference: string; buyer_name: string; buyer_email: string } | null;
    const n = (seenOnOrder.get(t.order_id) ?? 0) + 1;
    seenOnOrder.set(t.order_id, n);
    const base = t.holder_name || order?.buyer_name || "Guest";
    attendeeList.push({
      id: t.id,
      orderId: order?.reference ?? "",
      name: t.holder_name ? t.holder_name : n === 1 ? base : `${base} (guest ${n})`,
      email: t.holder_email || order?.buyer_email || "",
      eventSlug: slug,
      ticketType: typeNameById.get(t.ticket_type_id) ?? "Ticket",
      checkedInAt: t.checked_in_at ? lagosStamp(t.checked_in_at) : null,
      issuedAt: lagosStamp(t.created_at),
    });
  }

  // ---- Payouts ----
  const bankAccounts: BankAccount[] = (banks ?? []).map((b) => ({
    id: b.id,
    bank: b.bank_name,
    currency: "NGN",
    number: b.account_number,
    holder: b.account_name,
    status: b.status as BankAccount["status"],
  }));
  const payoutStatus = (st: string): PayoutStatus => (st === "paid" ? "Completed" : st === "failed" || st === "rejected" ? "Failed" : "Pending");
  const payouts: Payout[] = (payoutRows ?? []).map((p) => ({
    id: p.reference,
    amount: Number(p.net_kobo) / 100,
    accountId: p.bank_account_id ?? "",
    eventTitle: (rows ?? []).find((r) => r.id === p.event_id)?.title ?? null,
    requestedAt: lagosStamp(p.requested_at),
    processedAt: p.paid_at ? lagosStamp(p.paid_at) : null,
    status: payoutStatus(p.status),
  }));

  // Same rule as request_payout() in the database: only fully paid orders not yet settled, only once the event has ended.
  const unsettled = new Map<string, { gross: number; fee: number; n: number }>();
  let revenue = 0;
  let fee = 0;
  for (const o of orders ?? []) {
    if (o.status === "paid" || o.status === "partially_refunded") {
      revenue += Number(o.subtotal_kobo) / 100;
      fee += Number(o.fee_kobo) / 100;
    }
    if (o.status === "paid" && !o.payout_id) {
      const u = unsettled.get(o.event_id) ?? { gross: 0, fee: 0, n: 0 };
      u.gross += Number(o.subtotal_kobo) / 100;
      u.fee += Number(o.fee_kobo) / 100;
      u.n += 1;
      unsettled.set(o.event_id, u);
    }
  }
  const payoutEvents: PayoutEvent[] = [];
  for (const r of rows ?? []) {
    const u = unsettled.get(r.id);
    if (!u || !r.starts_at || !["published", "ongoing", "completed"].includes(r.status)) continue;
    const endMs = new Date(r.ends_at ?? r.starts_at).getTime();
    if (endMs > now.getTime()) continue;
    payoutEvents.push({ slug: r.slug, title: r.title, date: ymd(r.starts_at, r.timezone), gross: u.gross, fee: u.fee, net: u.gross - u.fee, orders: u.n });
  }
  const sumPayouts = (f: (p: Payout) => boolean) => payouts.filter(f).reduce((n, p) => n + p.amount, 0);
  const finance: Finance = {
    revenue,
    fee,
    earnings: revenue - fee,
    available: payoutEvents.reduce((n, e) => n + e.net, 0),
    pending: sumPayouts((p) => p.status === "Pending"),
    paidOut: sumPayouts((p) => p.status === "Completed"),
    feePercent: revenue > 0 ? Math.round((fee / revenue) * 100) : null,
  };

  return { today, events, drafts, ticketEvents, salesBySlug, attendeesBySlug, orders: orderList, attendees: attendeeList, bankAccounts, payouts, payoutEvents, finance };
}

/** Event names for the Analytics filter in the top bar (every page of the dashboard has it). */
export async function getEventOptions(): Promise<{ slug: string; title: string }[]> {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.from("events").select("slug, title").neq("status", "draft").order("starts_at", { ascending: false }).limit(200);
  return data ?? [];
}
