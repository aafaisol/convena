import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

export type CheckoutTicket = {
  id: string;
  name: string;
  description: string | null;
  /** Naira the buyer pays per ticket today (the early-bird price while it lasts). */
  price: number;
  min: number;
  max: number;
  /** Tickets left to buy, or null when the organizer didn't set a limit. */
  remaining: number | null;
  /** Why it can't be bought right now, or null. */
  blocked: string | null;
};

export type CheckoutEvent = {
  slug: string;
  title: string;
  image: string | null;
  dateLabel: string;
  timeLabel: string;
  place: string;
  /** Why nothing can be bought, or null when the event is on sale. */
  closed: string | null;
  tickets: CheckoutTicket[];
  methods: { card: boolean; bank_transfer: boolean; ussd: boolean };
  paymentsReady: boolean;
};

const MIN_ORDER_FLOOR = 1;

function labels(startsAt: string, endsAt: string | null, tz: string) {
  const zone = (() => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: tz });
      return tz;
    } catch {
      return "Africa/Lagos";
    }
  })();
  const day = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: zone });
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: zone });
  const s = new Date(startsAt);
  const e = endsAt ? new Date(endsAt) : null;
  return { dateLabel: day.format(s), timeLabel: e ? `${time.format(s)} – ${time.format(e)}` : time.format(s) };
}

/** Everything the checkout page needs, read fresh on every visit (stock and prices must never be cached). */
export async function loadCheckoutEvent(slug: string): Promise<CheckoutEvent | null> {
  const db = createAdminClient();
  const { data: ev } = await db
    .from("events")
    .select(
      "id, slug, title, banner_url, format, venue_name, city, starts_at, ends_at, timezone, status, visibility, ticket_types(id, name, description, price_kobo, quantity, unlimited, status, sales_start, sales_end, min_per_order, max_per_order, sort_order, early_bird_price_kobo, early_bird_ends_at, requires_approval)",
    )
    .eq("slug", slug)
    .in("status", ["published", "ongoing", "completed"])
    .maybeSingle();
  if (!ev) return null;

  const ids = (ev.ticket_types ?? []).map((t: { id: string }) => t.id);
  const [{ data: avail }, { data: codes }, { data: settings }] = await Promise.all([
    ids.length ? db.from("ticket_type_availability").select("ticket_type_id, remaining").in("ticket_type_id", ids) : Promise.resolve({ data: [] as { ticket_type_id: string; remaining: number }[] }),
    ids.length ? db.from("ticket_access_codes").select("ticket_type_id").in("ticket_type_id", ids) : Promise.resolve({ data: [] as { ticket_type_id: string }[] }),
    db.from("public_settings").select("payments").maybeSingle(),
  ]);
  const left = new Map((avail ?? []).map((a) => [a.ticket_type_id, Number(a.remaining)]));
  const coded = new Set((codes ?? []).map((c) => c.ticket_type_id));
  const now = Date.now();

  const tickets: CheckoutTicket[] = (ev.ticket_types ?? [])
    .filter((t: { status: string }) => t.status !== "hidden")
    .sort((a: { sort_order: number | null }, b: { sort_order: number | null }) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((t: Record<string, unknown>) => {
      const earlyOn = t.early_bird_price_kobo != null && t.early_bird_ends_at != null && new Date(t.early_bird_ends_at as string).getTime() > now;
      const kobo = Number(earlyOn ? t.early_bird_price_kobo : t.price_kobo);
      const remaining = t.unlimited ? null : (left.get(t.id as string) ?? 0);
      let blocked: string | null = null;
      if (t.status !== "active") blocked = "Not on sale";
      else if (t.sales_start && new Date(t.sales_start as string).getTime() > now) blocked = "Sales haven't started";
      else if (t.sales_end && new Date(t.sales_end as string).getTime() < now) blocked = "Sales closed";
      else if (t.requires_approval || coded.has(t.id as string)) blocked = "Not available online yet";
      else if (remaining !== null && remaining <= 0) blocked = "Sold out";
      const min = Math.max(MIN_ORDER_FLOOR, Number(t.min_per_order ?? 1));
      const max = Math.max(min, Number(t.max_per_order ?? 10));
      return {
        id: t.id as string,
        name: t.name as string,
        description: (t.description as string | null) || null,
        price: kobo / 100,
        min,
        max: remaining === null ? max : Math.min(max, remaining),
        remaining,
        blocked,
      };
    });

  const endsAt = ev.ends_at ?? ev.starts_at;
  const ended = ev.status === "completed" || new Date(endsAt).getTime() < now;
  const p = (settings?.payments ?? {}) as Record<string, unknown>;
  const place = ev.format === "online" ? "Online event" : [ev.venue_name, ev.city].filter(Boolean).join(", ") || "Venue to be announced";

  return {
    slug: ev.slug,
    title: ev.title,
    image: ev.banner_url,
    ...labels(ev.starts_at, ev.ends_at, ev.timezone),
    place,
    closed: ended ? "This event has ended, so tickets can't be bought any more." : tickets.length === 0 ? "Tickets aren't on sale yet. Check back soon." : null,
    tickets,
    methods: { card: p.acceptCards !== false, bank_transfer: p.acceptBankTransfers !== false, ussd: p.acceptUssd !== false },
    paymentsReady: !!process.env.FLUTTERWAVE_SECRET_KEY,
  };
}

/** What Convena keeps, as a percentage, using the Fees & Commissions rules: event override, then category, then verified/standard rate. */
export async function commissionRate(eventId: string, subtotalKobo: number, quantity: number): Promise<number> {
  const db = createAdminClient();
  const [{ data: ev }, { data: s }] = await Promise.all([
    db.from("events").select("commission_rate, categories(commission_rate), organizers(verified)").eq("id", eventId).maybeSingle(),
    db.from("platform_settings").select("fees").maybeSingle(),
  ]);
  const one = <T,>(v: T | T[] | null | undefined) => (Array.isArray(v) ? v[0] : v);
  const cat = one(ev?.categories) as { commission_rate: number | null } | undefined;
  const org = one(ev?.organizers) as { verified: boolean } | undefined;
  if (ev?.commission_rate != null) return Number(ev.commission_rate);
  if (cat?.commission_rate != null) return Number(cat.commission_rate);
  const f = (s?.fees ?? {}) as Record<string, string>;
  if (f.commissionType === "fixed") {
    const perTicket = Number(f.fixedAmount) * 100;
    return subtotalKobo > 0 && perTicket > 0 ? Math.min(30, ((perTicket * quantity) / subtotalKobo) * 100) : 0;
  }
  const rate = Number(org?.verified && f.verifiedRate ? f.verifiedRate : f.rate);
  return Number.isFinite(rate) ? Math.min(30, Math.max(0, rate)) : 0;
}
