/* PLACEHOLDER DATA. Replace each export with Supabase queries once real platform data exists. */
import { dayLabel } from "@/lib/dashboard-data";

export const admin = { name: "Convena Admin", firstName: "Admin", email: "admin@convena.com", initials: "CA" };

export type AdminRangeKey = "7" | "30" | "90";
export const ADMIN_RANGES: { value: AdminRangeKey; label: string; days: number }[] = [
  { value: "7", label: "Last 7 Days", days: 7 },
  { value: "30", label: "Last 30 Days", days: 30 },
  { value: "90", label: "Last 90 Days", days: 90 },
];

export type AdminStatKey = "events" | "users" | "tickets" | "revenue" | "fees";
export type AdminStat = { key: AdminStatKey; label: string; value: number; currency?: boolean; delta: number | null };

/** PLACEHOLDER totals for each range. `delta` is the % change against the previous period of the same length. */
export const adminStats: Record<AdminRangeKey, AdminStat[]> = {
  "7": [
    { key: "events", label: "Total Events", value: 296, delta: 6.4 },
    { key: "users", label: "Total Users", value: 5_712, delta: 9.2 },
    { key: "tickets", label: "Tickets Sold", value: 18_030, delta: 14.8 },
    { key: "revenue", label: "Total Revenue", value: 28_640_000, currency: true, delta: 17.3 },
  ],
  "30": [
    { key: "events", label: "Total Events", value: 1_248, delta: 12.6 },
    { key: "users", label: "Total Users", value: 24_860, delta: 18.9 },
    { key: "tickets", label: "Tickets Sold", value: 78_420, delta: 26.4 },
    { key: "revenue", label: "Total Revenue", value: 124_560_000, currency: true, delta: 31.7 },
  ],
  "90": [
    { key: "events", label: "Total Events", value: 3_402, delta: 21.1 },
    { key: "users", label: "Total Users", value: 61_940, delta: 34.5 },
    { key: "tickets", label: "Tickets Sold", value: 205_300, delta: 38.2 },
    { key: "revenue", label: "Total Revenue", value: 338_900_000, currency: true, delta: 42.9 },
  ],
};

/* ---------- Platform activity ---------- */

export type ActivityPoint = { label: string; tickets: number; orders: number };

/** Spreads `total` across `n` days along a rising, slightly wavy curve, then fixes rounding so the days add up exactly. */
export function spread(total: number, n: number, phase: number) {
  const raw = Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 1 : i / (n - 1);
    return 1 + 1.5 * t + Math.sin(i * 0.9 + phase) * 0.12 + Math.sin(i * 2.3 + phase) * 0.07;
  });
  const sum = raw.reduce((a, b) => a + b, 0);
  const days = raw.map((v) => Math.round((v / sum) * total));
  const diff = total - days.reduce((a, b) => a + b, 0);
  const at = days.indexOf(Math.max(...days));
  days[at] += diff;
  return days;
}

function buildActivity(range: AdminRangeKey): ActivityPoint[] {
  const days = ADMIN_RANGES.find((r) => r.value === range)!.days;
  const ticketsTotal = adminStats[range][2].value;
  const ordersTotal = Math.round(ticketsTotal / 2.2);
  const tickets = spread(ticketsTotal, days, 0);
  const orders = spread(ordersTotal, days, 1.7);
  return tickets.map((t, i) => ({ label: dayLabel(days - 1 - i), tickets: t, orders: orders[i] }));
}

/** PLACEHOLDER. Daily ticket sales and orders, oldest first; each series adds up to that range's stat card. */
export const activitySeries: Record<AdminRangeKey, ActivityPoint[]> = {
  "7": buildActivity("7"),
  "30": buildActivity("30"),
  "90": buildActivity("90"),
};

/* ---------- Sales by category ---------- */

export const CATEGORY_SHARES = [
  { name: "Tech & Innovation", pct: 34.8, color: "#6A12B8" },
  { name: "Education & Training", pct: 22.1, color: "#C084FC" },
  { name: "Business & Networking", pct: 17.9, color: "#F472B6" },
  { name: "Community & Social", pct: 12.6, color: "#FDBA9B" },
  { name: "Others", pct: 12.6, color: "#FDE68A" },
] as const;

/* ---------- Recent events and orders ---------- */

export type AdminEventStatus = "Published" | "Ongoing" | "Draft";
export const recentEvents: {
  id: string;
  name: string;
  short: string;
  date: string;
  city: string;
  status: AdminEventStatus;
  gradient: string;
}[] = [
  { id: "techfest-2027", name: "Techfest 2027", short: "Techfest 2027", date: "Jan 22, 2027", city: "Lagos", status: "Published", gradient: "from-[#2A0A5E] to-[#8B2BE0]" },
  { id: "campus-startup-summit", name: "Campus Startup Summit", short: "Startup Summit", date: "Feb 14, 2027", city: "Abuja", status: "Published", gradient: "from-[#3E0A78] to-[#B01DC9]" },
  { id: "design-bootcamp-2", name: "Design Bootcamp 2.0", short: "Design Bootcamp", date: "Dec 18, 2026", city: "Virtual", status: "Ongoing", gradient: "from-[#4C1D95] to-[#A855F7]" },
  { id: "students-leadership-conference", name: "Students Leadership Conference", short: "Students Leadership Conference", date: "Mar 6, 2027", city: "Ilorin", status: "Draft", gradient: "from-[#3B0764] to-[#7E22CE]" },
];

export type AdminOrderStatus = "Paid" | "Pending";
export const recentOrders: { id: string; event: string; buyer: string; amount: number; status: AdminOrderStatus }[] = [
  { id: "ORD-92341", event: "Techfest 2027", buyer: "Aisha Olamide", amount: 5_000, status: "Paid" },
  { id: "ORD-92340", event: "Startup Summit", buyer: "Mubaraq Kareem", amount: 10_000, status: "Paid" },
  { id: "ORD-92339", event: "Design Bootcamp 2.0", buyer: "Tawakal Olatunji", amount: 3_000, status: "Paid" },
  { id: "ORD-92338", event: "Techfest 2027", buyer: "Fatima Salihu", amount: 5_000, status: "Pending" },
  { id: "ORD-92337", event: "Leadership Conference", buyer: "Ismail Bello", amount: 10_000, status: "Paid" },
];

/* ---------- Platform health ---------- */

export type HealthState = "operational" | "degraded" | "down";
/** PLACEHOLDER. Replace with real checks (payment provider, database, queue, email). */
export const platformHealth: { name: string; state: HealthState }[] = [
  { name: "Payments", state: "operational" },
  { name: "Ticketing", state: "operational" },
  { name: "Check-in", state: "operational" },
  { name: "Notifications", state: "operational" },
];
