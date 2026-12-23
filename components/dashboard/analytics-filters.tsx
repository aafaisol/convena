"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { CalendarDays, Tag } from "lucide-react";

import { RANGES, type RangeKey } from "@/lib/dashboard-data";

import { SelectFilter } from "./select-filter";

type EventOption = { slug: string; title: string };
type Filters = { range: RangeKey; slug: string; setRange: (r: RangeKey) => void; setSlug: (s: string) => void; eventOptions: EventOption[] };

const Ctx = createContext<Filters | null>(null);

/** Lives in the dashboard layout so the top bar's dropdowns and the Analytics page share one state. */
export function AnalyticsFiltersProvider({ children, eventOptions = [] }: { children: ReactNode; eventOptions?: EventOption[] }) {
  const [range, setRange] = useState<RangeKey>("30");
  const [slug, setSlug] = useState("all");
  const value = useMemo(() => ({ range, slug, setRange, setSlug, eventOptions }), [range, slug, eventOptions]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAnalyticsFilters() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAnalyticsFilters must be used inside AnalyticsFiltersProvider");
  return ctx;
}

/** The two dropdowns. Rendered in the top bar on wide screens and in the page on small ones (give each its own idPrefix). */
export function AnalyticsFilterControls({ idPrefix, className }: { idPrefix: string; className?: string }) {
  const { range, slug, setRange, setSlug, eventOptions } = useAnalyticsFilters();
  const options = useMemo(() => [{ value: "all", label: "All Events" }, ...eventOptions.map((e) => ({ value: e.slug, label: e.title }))], [eventOptions]);
  return (
    <div className={className}>
      <div className="min-w-0 sm:w-44">
        <SelectFilter
          idPrefix={idPrefix}
          label="Date range"
          Icon={CalendarDays}
          value={range}
          onChange={(v) => setRange(v as RangeKey)}
          options={RANGES.map((r) => ({ value: r.key, label: r.label }))}
        />
      </div>
      <div className="min-w-0 sm:w-52">
        <SelectFilter idPrefix={idPrefix} label="Event" Icon={Tag} value={slug} onChange={setSlug} options={options} />
      </div>
    </div>
  );
}

/** Just the date-range dropdown (used by the Payouts page). */
export function RangeFilter({ idPrefix, className }: { idPrefix: string; className?: string }) {
  const { range, setRange } = useAnalyticsFilters();
  return (
    <div className={className}>
      <div className="min-w-0 sm:w-44">
        <SelectFilter
          idPrefix={idPrefix}
          label="Date range"
          Icon={CalendarDays}
          value={range}
          onChange={(v) => setRange(v as RangeKey)}
          options={RANGES.map((r) => ({ value: r.key, label: r.label }))}
        />
      </div>
    </div>
  );
}
