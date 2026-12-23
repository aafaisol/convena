export type PendingBank = { id: string; organizer: string; bank: string; number: string; holder: string; requestedAt: string };

import type { ActivityPoint, AdminRangeKey, AdminStat } from "@/lib/admin-data";

export type AdminDashboardData = {
  stats: Record<AdminRangeKey, AdminStat[]>;
  activity: Record<AdminRangeKey, ActivityPoint[]>;
  categories: { name: string; pct: number; color: string }[];
  recentEvents: { id: string; name: string; short: string; date: string; city: string; status: "Published" | "Ongoing" | "Pending" | "Completed" | "Cancelled" | "Draft"; gradient: string }[];
  recentOrders: { id: string; event: string; buyer: string; amount: number; status: "Paid" | "Pending" | "Other" }[];
  pendingEvents: number;
};

import type { ManagedCheckin } from "@/lib/admin-checkins-data";
import type { ManagedOrder } from "@/lib/admin-orders-data";
import type { ManagedTicket } from "@/lib/admin-tickets-data";

export type AdminOrdersData = { today: string; orders: ManagedOrder[] };
export type AdminTicketsData = {
  today: string;
  tickets: ManagedTicket[];
  events: { id: string; title: string }[];
  shares: { name: string; pct: number; color: string }[];
  sales: Record<"7" | "30" | "90", { label: string; tickets: number; orders: number }[]>;
};
export type AdminCheckinsData = { today: string; checkins: ManagedCheckin[]; totalAttendees: number; events: { id: string; title: string }[] };

export type ReportRange = {
  span: string;
  stats: { revenue: { value: number; delta: number | null }; tickets: { value: number; delta: number | null }; attendees: { value: number; delta: number | null }; events: { value: number; delta: number | null } };
  trend: { revenue: { label: string; value: number }[]; tickets: { label: string; value: number }[] };
  categories: { name: string; amount: number; pct: number }[];
  money: { gross: number; fee: number; earnings: number; payouts: number; pending: number };
};
export type AdminReportsData = { ranges: Record<"7" | "30" | "90", ReportRange>; ticketShares: { name: string; pct: number; color: string }[]; ticketShareTotal: number };

export type AdminEventDetail = {
  slug: string;
  title: string;
  summary: string | null;
  description: string | null;
  image: string | null;
  status: "draft" | "pending_review" | "published" | "ongoing" | "completed" | "cancelled";
  visibility: string;
  category: string;
  format: string;
  venue: string | null;
  address: string | null;
  city: string | null;
  onlineUrl: string | null;
  startsAt: string;
  endsAt: string | null;
  timezone: string;
  createdAt: string;
  publishedAt: string | null;
  commissionRate: number | null;
  organizer: { name: string; verified: boolean; status: string; email: string | null; phone: string | null; contactName: string | null };
  tickets: { id: string; name: string; price: number; quantity: number; unlimited: boolean; sold: number; revenue: number; status: string; salesStart: string | null; salesEnd: string | null }[];
  totals: { orders: number; paidOrders: number; ticketsSold: number; revenue: number; fees: number; checkedIn: number };
  recentOrders: { reference: string; buyer: string; email: string; amount: number; status: string; placedAt: string; tickets: number }[];
};
