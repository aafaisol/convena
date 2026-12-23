"use client";

import { CalendarDays, Ticket, Users, Wallet } from "lucide-react";

import { recentTotals } from "@/lib/analytics-data";
import { formatNaira } from "@/lib/dashboard-data";

import { useDashboardData } from "./dashboard-data";

type StatKey = "events" | "tickets" | "attendees" | "revenue";

const STYLE: Record<StatKey, { Icon: typeof Ticket; card: string; icon: string }> = {
  events: { Icon: CalendarDays, card: "bg-[#F1EAFE]", icon: "bg-[#6D28F2] text-white" },
  tickets: { Icon: Ticket, card: "bg-[#FFEFE6]", icon: "bg-[#F0524D] text-white" },
  attendees: { Icon: Users, card: "bg-[#E4F7EE]", icon: "bg-[#12A150] text-white" },
  revenue: { Icon: Wallet, card: "bg-[#F1EAFE]", icon: "bg-[#B01DC9] text-white" },
};

export function StatCards() {
  const { events, orders, attendees, today } = useDashboardData();
  const paid = orders.filter((o) => o.status === "Completed");
  const recent = recentTotals(orders, 30, today);
  const live = events.filter((e) => e.status === "Upcoming" || e.status === "Ongoing").length;

  const stats: { key: StatKey; label: string; value: string; note: string }[] = [
    { key: "events", label: "Total Events", value: events.length.toLocaleString("en-US"), note: `${live} upcoming or live` },
    { key: "tickets", label: "Tickets Sold", value: paid.reduce((n, o) => n + o.quantity, 0).toLocaleString("en-US"), note: `${recent.tickets.toLocaleString("en-US")} in the last 30 days` },
    { key: "attendees", label: "Total Attendees", value: attendees.length.toLocaleString("en-US"), note: `${attendees.filter((a) => a.checkedInAt).length.toLocaleString("en-US")} checked in` },
    { key: "revenue", label: "Total Revenue", value: formatNaira(paid.reduce((n, o) => n + o.amount, 0)), note: `${formatNaira(recent.revenue)} in the last 30 days` },
  ];

  return (
    <section aria-label="Summary" className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => {
        const { Icon, card, icon } = STYLE[stat.key];
        return (
          <article key={stat.key} className={`rounded-2xl p-5 ${card}`}>
            <div className="flex items-center gap-3">
              <span aria-hidden className={`grid size-11 shrink-0 place-items-center rounded-xl ${icon}`}>
                <Icon className="size-5" />
              </span>
              <h2 className="text-sm font-semibold text-[#4A4862]">{stat.label}</h2>
            </div>
            <p className="mt-4 truncate text-3xl font-extrabold tracking-tight text-[#14122B]">{stat.value}</p>
            <p className="mt-2 text-xs text-[#5B5B70]">{stat.note}</p>
          </article>
        );
      })}
    </section>
  );
}
