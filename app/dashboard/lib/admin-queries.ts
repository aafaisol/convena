import "server-only";

import { connection } from "next/server";

import type { ManagedEvent, ManagedStatus } from "@/lib/admin-events-data";
import type { AccountType, ManagedOrganizer, OrganizerStatus } from "@/lib/admin-organizers-data";
import type { ManagedPayout, PayoutStatus } from "@/lib/admin-payouts-data";
import type { ManagedUser, UserRole, UserStatus } from "@/lib/admin-users-data";
import { clock, ymd } from "@/lib/dashboard-queries";
import { createClient } from "@/lib/supabase/server";

/* Everything here runs as the signed-in admin. Row-level security lets an admin read every row, and nobody else. */

const LIMIT = 5000;
const DAY = 86_400_000;
const isoPlus = (base: string, days: number) => new Date(Date.parse(`${base}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
const initialsOf = (name: string) =>
  name.replace(/\(.*\)/, "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

export async function adminToday() {
  await connection();
  return ymd(new Date().toISOString(), "Africa/Lagos");
}

type Sums = Map<string, { sold: number; revenue: number }>;

/** Tickets and revenue per event, from paid orders. */
async function salesByEvent(): Promise<Sums> {
  const supabase = await createClient();
  const { data } = await supabase.from("orders").select("event_id, subtotal_kobo, order_items(quantity)").in("status", ["paid", "partially_refunded"]).limit(LIMIT);
  const m: Sums = new Map();
  for (const o of data ?? []) {
    const e = m.get(o.event_id) ?? { sold: 0, revenue: 0 };
    e.revenue += Number(o.subtotal_kobo) / 100;
    e.sold += ((o.order_items ?? []) as { quantity: number }[]).reduce((n, i) => n + i.quantity, 0);
    m.set(o.event_id, e);
  }
  return m;
}

const EVENT_STATUS: Record<string, ManagedStatus> = {
  pending_review: "Pending Review",
  published: "Published",
  ongoing: "Ongoing",
  completed: "Completed",
  cancelled: "Cancelled",
  draft: "Draft",
};

export async function getAdminEvents(): Promise<{ today: string; events: ManagedEvent[] }> {
  const today = await adminToday();
  const supabase = await createClient();
  const [{ data: rows }, sales] = await Promise.all([
    supabase
      .from("events")
      .select("id, slug, title, description, status, starts_at, ends_at, timezone, venue_name, city, is_online, created_at, categories(name), organizers(org_name)")
      .order("created_at", { ascending: false })
      .limit(LIMIT),
    salesByEvent(),
  ]);
  const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);
  const events: ManagedEvent[] = (rows ?? []).map((r) => {
    const org = one(r.organizers as { org_name: string } | { org_name: string }[] | null)?.org_name ?? "Unknown organizer";
    const tz = r.timezone || "Africa/Lagos";
    const s = sales.get(r.id);
    return {
      id: r.slug,
      title: r.title,
      description: r.description ?? "",
      organizer: org,
      organizerInitials: initialsOf(org),
      category: one(r.categories as { name: string } | { name: string }[] | null)?.name ?? "Uncategorised",
      date: r.starts_at ? ymd(r.starts_at, tz) : "",
      time: r.starts_at ? clock(r.starts_at, tz) : "",
      location: r.is_online ? "Online" : [r.venue_name, r.city].filter(Boolean).join(", ") || "Not set",
      ticketsSold: s?.sold ?? 0,
      revenue: s?.revenue ?? 0,
      status: EVENT_STATUS[r.status] ?? "Draft",
    };
  });
  return { today, events };
}

export async function getAdminOrganizers(): Promise<{ today: string; organizers: ManagedOrganizer[] }> {
  const today = await adminToday();
  const supabase = await createClient();
  const [{ data: orgs }, { data: evs }, sales] = await Promise.all([
    supabase.from("organizers").select("id, org_name, org_type, verified, status, created_at, profiles(email, full_name)").order("created_at", { ascending: false }).limit(LIMIT),
    supabase.from("events").select("id, organizer_id").neq("status", "draft").limit(LIMIT),
    salesByEvent(),
  ]);
  const per = new Map<string, { events: number; sold: number; revenue: number }>();
  for (const e of evs ?? []) {
    const p = per.get(e.organizer_id) ?? { events: 0, sold: 0, revenue: 0 };
    p.events += 1;
    const s = sales.get(e.id);
    p.sold += s?.sold ?? 0;
    p.revenue += s?.revenue ?? 0;
    per.set(e.organizer_id, p);
  }
  const type = (t: string): AccountType => (t === "organization" ? "Organization" : t === "business" ? "Business" : "Individual");
  const organizers: ManagedOrganizer[] = (orgs ?? []).map((o) => {
    const prof = (Array.isArray(o.profiles) ? o.profiles[0] : o.profiles) as { email: string; full_name: string } | null;
    const p = per.get(o.id);
    const status: OrganizerStatus = o.status === "suspended" ? "Suspended" : o.verified ? "Verified" : "Pending";
    return {
      id: o.id,
      name: o.org_name,
      initials: initialsOf(o.org_name),
      email: prof?.email ?? "",
      type: type(o.org_type),
      events: p?.events ?? 0,
      ticketsSold: p?.sold ?? 0,
      revenue: p?.revenue ?? 0,
      status,
      joined: ymd(o.created_at, "Africa/Lagos"),
    };
  });
  return { today, organizers };
}

export async function getAdminUsers(): Promise<{ today: string; users: ManagedUser[] }> {
  const today = await adminToday();
  const supabase = await createClient();
  const [{ data: profs }, { data: tickets }, { data: orders }] = await Promise.all([
    supabase.from("profiles").select("id, email, full_name, phone, role, status, last_seen_at, created_at").order("created_at", { ascending: false }).limit(LIMIT),
    supabase.from("tickets").select("holder_email, event_id").limit(20000),
    supabase.from("orders").select("buyer_email, subtotal_kobo, fee_kobo, status").in("status", ["paid", "partially_refunded"]).limit(LIMIT),
  ]);
  const byEmail = new Map<string, { tickets: number; events: Set<string>; spent: number }>();
  const slot = (email: string) => {
    const k = email.toLowerCase();
    let v = byEmail.get(k);
    if (!v) byEmail.set(k, (v = { tickets: 0, events: new Set(), spent: 0 }));
    return v;
  };
  for (const t of tickets ?? []) if (t.holder_email) { const v = slot(t.holder_email); v.tickets += 1; v.events.add(t.event_id); }
  for (const o of orders ?? []) slot(o.buyer_email).spent += (Number(o.subtotal_kobo) + Number(o.fee_kobo ?? 0)) / 100;

  const users: ManagedUser[] = (profs ?? []).map((p) => {
    const role: UserRole = p.role === "admin" ? "Admin" : p.role === "organizer" ? "Organizer" : "Attendee";
    const buys = byEmail.get(p.email.toLowerCase());
    const status: UserStatus = p.status === "suspended" ? "Suspended" : "Active";
    return {
      id: p.id,
      name: p.full_name || p.email.split("@")[0],
      initials: initialsOf(p.full_name || p.email),
      email: p.email,
      phone: p.phone ?? "",
      role,
      eventsAttended: role === "Admin" ? null : (buys?.events.size ?? 0),
      ticketsPurchased: role === "Admin" ? null : (buys?.tickets ?? 0),
      totalSpent: role === "Admin" ? null : (buys?.spent ?? 0),
      status,
      joined: ymd(p.created_at, "Africa/Lagos"),
      lastActive: p.last_seen_at ? ymd(p.last_seen_at, "Africa/Lagos") : "",
    };
  });
  return { today, users };
}

export type { PendingBank } from "@/lib/admin-queries-types";
import type { PendingBank } from "@/lib/admin-queries-types";

const PAYOUT_STATUS: Record<string, PayoutStatus> = { pending: "Pending", processing: "Processing", paid: "Paid", failed: "Failed", rejected: "Failed" };

export async function getAdminPayouts(): Promise<{ today: string; payouts: ManagedPayout[]; pendingBanks: PendingBank[]; feeRate: number | null }> {
  const today = await adminToday();
  const supabase = await createClient();
  const [{ data: rows }, { data: banks }] = await Promise.all([
    supabase
      .from("payouts")
      .select("id, reference, gross_kobo, fee_kobo, net_kobo, status, requested_at, paid_at, events(slug, title, starts_at, timezone, categories(name)), organizers(org_name)")
      .order("requested_at", { ascending: false })
      .limit(LIMIT),
    supabase.from("organizer_bank_accounts").select("id, bank_name, account_number, account_name, created_at, organizers(org_name)").eq("status", "pending").order("created_at", { ascending: true }).limit(200),
  ]);
  const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);
  let gross = 0;
  let fee = 0;
  const payouts: ManagedPayout[] = (rows ?? []).map((r) => {
    const ev = one(r.events as unknown as { slug: string; title: string; starts_at: string | null; timezone: string; categories: { name: string } | { name: string }[] | null } | null);
    const org = one(r.organizers as unknown as { org_name: string } | { org_name: string }[] | null)?.org_name ?? "Unknown organizer";
    gross += Number(r.gross_kobo) / 100;
    fee += Number(r.fee_kobo) / 100;
    return {
      id: r.reference,
      organizer: org,
      organizerInitials: initialsOf(org),
      eventId: ev?.slug ?? "",
      eventTitle: ev?.title ?? "Event",
      eventCategory: one(ev?.categories ?? null)?.name ?? "Uncategorised",
      eventDate: ev?.starts_at ? ymd(ev.starts_at, ev.timezone || "Africa/Lagos") : "",
      gross: Number(r.gross_kobo) / 100,
      fee: Number(r.fee_kobo) / 100,
      net: Number(r.net_kobo) / 100,
      status: PAYOUT_STATUS[r.status] ?? "Pending",
      requestedAt: ymd(r.requested_at, "Africa/Lagos"),
      paidAt: r.paid_at ? ymd(r.paid_at, "Africa/Lagos") : null,
    };
  });
  const pendingBanks: PendingBank[] = (banks ?? []).map((b) => ({
    id: b.id,
    organizer: one(b.organizers as unknown as { org_name: string } | { org_name: string }[] | null)?.org_name ?? "Unknown organizer",
    bank: b.bank_name,
    number: b.account_number,
    holder: b.account_name,
    requestedAt: ymd(b.created_at, "Africa/Lagos"),
  }));
  return { today, payouts, pendingBanks, feeRate: gross > 0 ? fee / gross : null };
}

/* ---------- Dashboard ---------- */

import type { ActivityPoint, AdminRangeKey, AdminStat } from "@/lib/admin-data";
import type { AdminDashboardData } from "@/lib/admin-queries-types";

const RANGE_DAYS: Record<AdminRangeKey, number> = { "7": 7, "30": 30, "90": 90 };
const CAT_COLORS = ["#6A12B8", "#C084FC", "#F472B6", "#FDBA9B", "#FDE68A"];
const dayNum = (s: string) => Math.floor(Date.parse(`${s}T00:00:00Z`) / DAY);
const shortLabel = (n: number) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(n * DAY));
const longDate = (iso: string, tz: string) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: tz }).format(new Date(iso));
const pctChange = (cur: number, prev: number): number | null => (prev > 0 ? Math.round(((cur - prev) / prev) * 1000) / 10 : null);

export async function getAdminDashboard(): Promise<AdminDashboardData> {
  const today = await adminToday();
  const supabase = await createClient();
  const [{ data: evs }, { data: ords }, { data: profs }] = await Promise.all([
    supabase.from("events").select("id, slug, title, status, starts_at, timezone, city, is_online, created_at, categories(name)").neq("status", "draft").order("created_at", { ascending: false }).limit(LIMIT),
    supabase.from("orders").select("id, reference, event_id, buyer_name, status, subtotal_kobo, created_at, order_items(quantity)").order("created_at", { ascending: false }).limit(LIMIT),
    supabase.from("profiles").select("created_at").limit(LIMIT * 4),
  ]);
  const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);
  const t = dayNum(today);
  const dayOf = (iso: string) => dayNum(ymd(iso, "Africa/Lagos"));
  const paid = (ords ?? []).filter((o) => o.status === "paid" || o.status === "partially_refunded");
  const qty = (o: { order_items: unknown }) => ((o.order_items ?? []) as { quantity: number }[]).reduce((n, i) => n + i.quantity, 0);

  const stats = {} as Record<AdminRangeKey, AdminStat[]>;
  const activity = {} as Record<AdminRangeKey, ActivityPoint[]>;
  for (const key of Object.keys(RANGE_DAYS) as AdminRangeKey[]) {
    const days = RANGE_DAYS[key];
    const lo = t - days + 1;
    const plo = lo - days;
    const inCur = (n: number) => n >= lo && n <= t;
    const inPrev = (n: number) => n >= plo && n < lo;
    const count = (rows: { created_at: string }[], f: (n: number) => boolean) => rows.filter((r) => f(dayOf(r.created_at))).length;
    const sum = (f: (n: number) => boolean, pick: (o: (typeof paid)[number]) => number) => paid.reduce((n, o) => (f(dayOf(o.created_at)) ? n + pick(o) : n), 0);
    const evC = count(evs ?? [], inCur), evP = count(evs ?? [], inPrev);
    const usC = count(profs ?? [], inCur), usP = count(profs ?? [], inPrev);
    const tkC = sum(inCur, qty), tkP = sum(inPrev, qty);
    const rvC = sum(inCur, (o) => Number(o.subtotal_kobo) / 100), rvP = sum(inPrev, (o) => Number(o.subtotal_kobo) / 100);
    stats[key] = [
      { key: "events", label: "New Events", value: evC, delta: pctChange(evC, evP) },
      { key: "users", label: "New Users", value: usC, delta: pctChange(usC, usP) },
      { key: "tickets", label: "Tickets Sold", value: tkC, delta: pctChange(tkC, tkP) },
      { key: "revenue", label: "Ticket Revenue", value: rvC, currency: true, delta: pctChange(rvC, rvP) },
    ];
    activity[key] = Array.from({ length: days }, (_, i) => {
      const n = lo + i;
      const dayOrders = paid.filter((o) => dayOf(o.created_at) === n);
      return { label: shortLabel(n), tickets: dayOrders.reduce((a, o) => a + qty(o), 0), orders: dayOrders.length };
    });
  }

  // Revenue share by category, last 30 days: top four plus "Others".
  const catOf = new Map((evs ?? []).map((e) => [e.id, one(e.categories as unknown as { name: string } | { name: string }[] | null)?.name ?? "Uncategorised"]));
  const byCat = new Map<string, number>();
  for (const o of paid) if (dayOf(o.created_at) > t - 30) byCat.set(catOf.get(o.event_id) ?? "Uncategorised", (byCat.get(catOf.get(o.event_id) ?? "Uncategorised") ?? 0) + Number(o.subtotal_kobo) / 100);
  const ranked = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
  const top = ranked.slice(0, 4);
  const rest = ranked.slice(4).reduce((n, [, v]) => n + v, 0);
  const parts = [...top, ...(rest > 0 ? ([["Others", rest]] as [string, number][]) : [])];
  const total = parts.reduce((n, [, v]) => n + v, 0);
  const categories = parts.map(([name, v], i) => ({ name, pct: total ? Math.round((v / total) * 1000) / 10 : 0, color: CAT_COLORS[i] }));

  const GRADS = ["from-[#2A0A5E] to-[#8B2BE0]", "from-[#3E0A78] to-[#B01DC9]", "from-[#4C1D95] to-[#A855F7]", "from-[#3B0764] to-[#7E22CE]"];
  const eventTitle = new Map((evs ?? []).map((e) => [e.id, e.title]));
  const recentEvents = (evs ?? []).slice(0, 4).map((e, i) => ({
    id: e.slug,
    name: e.title,
    short: e.title.length > 18 ? `${e.title.slice(0, 16)}…` : e.title,
    date: e.starts_at ? longDate(e.starts_at, e.timezone || "Africa/Lagos") : "Date not set",
    city: e.is_online ? "Online" : (e.city ?? "—"),
    status: e.status === "published" ? ("Published" as const) : e.status === "ongoing" ? ("Ongoing" as const) : e.status === "pending_review" ? ("Pending" as const) : e.status === "completed" ? ("Completed" as const) : e.status === "cancelled" ? ("Cancelled" as const) : ("Draft" as const),
    gradient: GRADS[i % GRADS.length],
  }));
  const recentOrders = (ords ?? []).slice(0, 5).map((o) => ({
    id: o.reference,
    event: eventTitle.get(o.event_id) ?? "Event",
    buyer: o.buyer_name,
    amount: Number(o.subtotal_kobo) / 100,
    status: o.status === "paid" || o.status === "partially_refunded" ? ("Paid" as const) : o.status === "pending" ? ("Pending" as const) : ("Other" as const),
  }));
  const pendingEvents = (evs ?? []).filter((e) => e.status === "pending_review").length;
  return { stats, activity, categories, recentEvents, recentOrders, pendingEvents };
}
