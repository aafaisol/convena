"use client";

import { CalendarDays, CheckCircle2, FileEdit, Play } from "lucide-react";

import { useDashboardData } from "./dashboard-data";

export function EventStats() {
  const { events, drafts } = useDashboardData();
  const items = [
    { label: "Total Events", value: events.length, Icon: CalendarDays, card: "bg-[#F1EAFE]", icon: "text-[#6D28F2]" },
    { label: "Upcoming", value: events.filter((e) => e.status === "Upcoming").length, Icon: Play, card: "bg-[#FFEFE6]", icon: "text-[#F0524D]" },
    { label: "Completed", value: events.filter((e) => e.status === "Completed").length, Icon: CheckCircle2, card: "bg-[#E4F7EE]", icon: "text-[#12A150]" },
    { label: "Drafts", value: drafts.length, Icon: FileEdit, card: "bg-[#F1EAFE]", icon: "text-[#6D28F2]" },
  ];

  return (
    <section aria-label="Event summary" className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map(({ label, value, Icon, card, icon }) => (
        <article key={label} className={`flex items-center gap-4 rounded-2xl p-5 ${card}`}>
          <Icon aria-hidden className={`size-9 shrink-0 ${icon}`} strokeWidth={1.75} />
          <div>
            <h2 className="text-sm font-semibold text-[#14122B]">{label}</h2>
            <p className="mt-1 flex items-center gap-3 text-3xl font-extrabold tracking-tight text-[#14122B]">
              {value}
            </p>
          </div>
        </article>
      ))}
    </section>
  );
}
