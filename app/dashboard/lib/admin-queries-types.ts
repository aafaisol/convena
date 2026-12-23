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
