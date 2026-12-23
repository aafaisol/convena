/* PLACEHOLDER DATA. 486 payouts requested over the last 30 days against events from the Events page. Replace with a
   Supabase query (paged and filtered on the server) once real settlements exist. */
import { dayLabel, MOCK_TODAY } from "@/lib/dashboard-data";
import { ADMIN_RANGES, spread, type AdminRangeKey } from "@/lib/admin-data";
import { managedEvents, type EventCategoryName } from "@/lib/admin-events-data";

export const PAYOUT_STATUSES = ["Pending", "Processing", "Paid", "Failed"] as const;
export type PayoutStatus = (typeof PAYOUT_STATUSES)[number];

export type ManagedPayout = {
  id: string;
  organizer: string;
  organizerInitials: string;
  eventId: string;
  eventTitle: string;
  eventCategory: EventCategoryName;
  /** YYYY-MM-DD */
  eventDate: string;
  gross: number;
  fee: number;
  net: number;
  status: PayoutStatus;
  /** YYYY-MM-DD */
  requestedAt: string;
  /** YYYY-MM-DD, or null until the money has been sent. */
  paidAt: string | null;
};

export const TOTAL_PAYOUTS = 486;
/** What Convena keeps from each payout, as shown in the table header. */
export const PAYOUT_FEE_RATE = 0.075;
const PENDING_COUNT = 12;
const PROCESSING_COUNT = 6;
/** The Pending Payouts card: the 12 pending requests add up to exactly this. */
export const PENDING_TOTAL = 4_200_000;
const GROSS_TOTAL = 96_400_000;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const dayPlus = (days: number) => new Date(Date.parse(`${MOCK_TODAY}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
const feeOf = (gross: number) => Math.round(gross * PAYOUT_FEE_RATE);

function build(): ManagedPayout[] {
  const rand = rng(486);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
  const eligible = managedEvents.filter((e) => e.status === "Published" || e.status === "Ongoing" || e.status === "Completed");

  // Payouts per day follow a rising curve; each day's gross adds up to that day's share of the total.
  const perDay = spread(TOTAL_PAYOUTS, 30, 0.4);
  const dayGross = spread(GROSS_TOTAL, 30, 1.3);
  const rows: ManagedPayout[] = [];
  for (let d = 0; d < 30; d++) {
    const n = perDay[d];
    const weights = Array.from({ length: n }, () => 0.15 + rand() ** 2 * 2.4);
    const wSum = weights.reduce((a, b) => a + b, 0);
    let left = dayGross[d];
    weights.forEach((w, i) => {
      const gross = i === n - 1 ? left : Math.round((dayGross[d] * w) / wSum / 100) * 100;
      left -= gross;
      const ev = pick(eligible);
      rows.push({ id: "", organizer: ev.organizer, organizerInitials: ev.organizerInitials, eventId: ev.id, eventTitle: ev.title, eventCategory: ev.category, eventDate: ev.date, gross, fee: feeOf(gross), net: gross - feeOf(gross), status: "Paid", requestedAt: dayPlus(d - 29), paidAt: null });
    });
  }
  rows.reverse(); // newest first
  // Spread the requests within a day in a stable order, then number them.
  rows.forEach((r, i) => (r.id = `PAY-${String(TOTAL_PAYOUTS - i).padStart(4, "0")}`));

  // The newest requests are the ones still waiting or in flight.
  const recent = Array.from({ length: 60 }, (_, i) => i);
  for (let i = recent.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [recent[i], recent[j]] = [recent[j], recent[i]];
  }
  const pending = recent.slice(0, PENDING_COUNT).map((i) => rows[i]);
  const processing = recent.slice(PENDING_COUNT, PENDING_COUNT + PROCESSING_COUNT).map((i) => rows[i]);
  pending.forEach((r) => (r.status = "Pending"));
  processing.forEach((r) => (r.status = "Processing"));

  // Make the pending requests add up to exactly PENDING_TOTAL (net of the fee).
  const netSum = () => pending.reduce((s, r) => s + r.net, 0);
  const k = PENDING_TOTAL / netSum();
  pending.forEach((r) => {
    r.gross = Math.round((r.gross * k) / 100) * 100;
    r.fee = feeOf(r.gross);
    r.net = r.gross - r.fee;
  });
  const lastP = pending[pending.length - 1];
  const target = PENDING_TOTAL - pending.slice(0, -1).reduce((s, r) => s + r.net, 0);
  lastP.gross = Math.round(target / (1 - PAYOUT_FEE_RATE));
  for (let guard = 0; guard < 50; guard++) {
    lastP.fee = feeOf(lastP.gross);
    lastP.net = lastP.gross - lastP.fee;
    if (lastP.net === target) break;
    lastP.gross += lastP.net < target ? 1 : -1;
  }

  // Paid payouts arrive one or two days after the request (never in the future).
  for (const r of rows) {
    if (r.status !== "Paid") continue;
    const sent = new Date(Date.parse(`${r.requestedAt}T00:00:00Z`) + (rand() < 0.7 ? 1 : 2) * 86_400_000).toISOString().slice(0, 10);
    r.paidAt = sent > MOCK_TODAY ? MOCK_TODAY : sent;
  }
  return rows;
}

/** PLACEHOLDER. Newest first. */
export const managedPayouts: ManagedPayout[] = build();
export const PAYOUT_ORGANIZERS = [...new Set(managedPayouts.map((p) => p.organizer))].sort();

/* ---------- Payout trend ---------- */

export type PayoutTrendPoint = { label: string; amount: number };

/** Daily gross payouts requested, oldest first. The 30-day series comes straight from the rows above. */
function buildTrend(range: AdminRangeKey): PayoutTrendPoint[] {
  const days = ADMIN_RANGES.find((r) => r.value === range)!.days;
  const byDay = new Map<string, number>();
  for (const p of managedPayouts) byDay.set(p.requestedAt, (byDay.get(p.requestedAt) ?? 0) + p.gross);
  const recent = Array.from({ length: 30 }, (_, i) => byDay.get(dayPlus(i - 29)) ?? 0);
  // Before that, a slower period (about 32% below it), so 90 days has something to show.
  const older = spread(Math.round(GROSS_TOTAL * 1.1), 60, 2.2);
  const all = [...older, ...recent];
  return all.slice(90 - days).map((amount, i) => ({ label: dayLabel(days - 1 - i), amount }));
}

export const payoutTrend: Record<AdminRangeKey, PayoutTrendPoint[]> = { "7": buildTrend("7"), "30": buildTrend("30"), "90": buildTrend("90") };
