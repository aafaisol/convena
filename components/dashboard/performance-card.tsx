"use client";

import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";

import { dailyTicketSeries } from "@/lib/analytics-data";
import { RANGES, type RangeKey } from "@/lib/dashboard-data";

import { useDashboardData } from "./dashboard-data";
import { PerformanceChart } from "./performance-chart";

export function PerformanceCard() {
  const { orders, today } = useDashboardData();
  const [range, setRange] = useState<RangeKey>("30");
  const series = useMemo(() => dailyTicketSeries(orders, Number(range), today), [orders, range, today]);
  const none = series.every((p) => p.value === 0);

  return (
    <section aria-labelledby="performance-title" className="min-w-0 rounded-2xl border border-[#E4DAF6] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="performance-title" className="text-lg font-extrabold text-[#14122B]">
            Event Performance
          </h2>
          <p className="text-sm text-[#5B5B70]">Tickets sold per day</p>
        </div>
        <div className="relative">
          <label htmlFor="performance-range" className="sr-only">
            Time range
          </label>
          <select
            id="performance-range"
            value={range}
            onChange={(event) => setRange(event.target.value as RangeKey)}
            className="h-10 appearance-none rounded-xl border border-[#E4DAF6] bg-white pl-3.5 pr-9 text-sm font-semibold text-[#14122B] outline-none focus-visible:border-[#6D28F2] focus-visible:ring-2 focus-visible:ring-[#6D28F2]/25"
          >
            {RANGES.map((r) => (
              <option key={r.key} value={r.key}>
                {r.label}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#5B5B70]" />
        </div>
      </div>
      <div className="mt-4">
        {none ? (
          <p className="grid h-[280px] place-items-center rounded-xl bg-[#FBF8FF] px-6 text-center text-sm text-[#5B5B70]">
            No tickets sold in this period yet. Sales will chart here as they come in.
          </p>
        ) : (
          <PerformanceChart data={series} unit="tickets" />
        )}
      </div>
    </section>
  );
}
