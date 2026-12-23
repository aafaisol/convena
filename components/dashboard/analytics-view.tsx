"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChartPie,
  Coins,
  Repeat,
  Ticket,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

import { computeAnalytics, type Delta } from "@/lib/analytics-data";
import { formatNaira } from "@/lib/dashboard-data";

import { AnalyticsFilterControls, useAnalyticsFilters } from "./analytics-filters";
import { useDashboardData } from "./dashboard-data";
import { EmptyState } from "./empty-state";
import { CATEGORY } from "./event-visuals";
import { RevenueChart } from "./revenue-chart";

const card = "rounded-2xl border border-[#E4DAF6] bg-white p-5 sm:p-6";

function DeltaBadge({ delta }: { delta: Delta }) {
  if (delta === null) return null;
  const up = delta >= 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${up ? "bg-[#D3F2E2] text-[#0B7A3B]" : "bg-[#FFE3E1] text-[#B42318]"}`}>
      <Icon className="size-3" aria-hidden />
      <span className="sr-only">{up ? "Up" : "Down"} </span>
      {up ? "+" : "−"}
      {Math.abs(delta)}%
    </span>
  );
}

const MIX_COLORS: Record<string, string> = { t0: "#6A12B8", t1: "#9B5CF0", t2: "#C4A0F5", others: "#E4D6FB" };

function Donut({ mix, total }: { mix: { key: string; label: string; share: number }[]; total: number }) {
  const R = 52;
  const C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <div className="relative size-44 shrink-0">
      <svg viewBox="0 0 140 140" className="size-full -rotate-90" role="img" aria-label={`Tickets by type: ${mix.map((m) => `${m.label} ${m.share}%`).join(", ")}`}>
        <circle cx="70" cy="70" r={R} fill="none" stroke="#F1EAFE" strokeWidth="22" />
        {mix.map((m) => {
          const len = (m.share / 100) * C;
          const el = (
            <circle
              key={m.key}
              cx="70"
              cy="70"
              r={R}
              fill="none"
              stroke={MIX_COLORS[m.key]}
              strokeWidth="22"
              strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`}
              strokeDashoffset={-offset}
            />
          );
          offset += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="text-2xl font-extrabold text-[#14122B]">{total.toLocaleString("en-US")}</p>
          <p className="text-xs text-[#5B5B70]">Tickets</p>
        </div>
      </div>
    </div>
  );
}

export function AnalyticsView() {
  const { range, slug } = useAnalyticsFilters();
  const data = useDashboardData();
  const a = useMemo(
    () => computeAnalytics(range, slug, { today: data.today, events: data.events, orders: data.orders, attendees: data.attendees }),
    [range, slug, data.today, data.events, data.orders, data.attendees],
  );

  const stats: { label: string; value: string; Icon: LucideIcon; card: string; icon: string; delta: Delta }[] = [
    { label: "Tickets Sold", value: a.tickets.toLocaleString("en-US"), Icon: Ticket, card: "bg-[#F1EAFE]", icon: "text-[#6D28F2]", delta: a.deltas.tickets },
    { label: "Total Revenue", value: formatNaira(a.revenue), Icon: Coins, card: "bg-[#FFEFE6]", icon: "text-[#C2410C]", delta: a.deltas.revenue },
    { label: "Total Attendees", value: a.attendees.toLocaleString("en-US"), Icon: Users, card: "bg-[#E4F7EE]", icon: "text-[#12A150]", delta: a.deltas.attendees },
    { label: "Check-in Rate", value: a.checkInRate === null ? "—" : `${a.checkInRate}%`, Icon: ChartPie, card: "bg-[#F1EAFE]", icon: "text-[#6D28F2]", delta: null },
  ];

  const insights: { label: string; value: string; Icon: LucideIcon; tint: string }[] = [
    { label: "Total Attendees", value: a.attendees.toLocaleString("en-US"), Icon: Users, tint: "bg-[#F1EAFE] text-[#6D28F2]" },
    { label: "Checked In", value: a.checkInRate === null ? "—" : `${a.checkInRate}%`, Icon: UserCheck, tint: "bg-[#E4F7EE] text-[#12A150]" },
    { label: "Unique Attendees", value: a.unique.attendees.toLocaleString("en-US"), Icon: UsersRound, tint: "bg-[#F1EAFE] text-[#6D28F2]" },
    { label: "Avg. Tickets per Buyer", value: a.unique.avgTicketsPerBuyer.toFixed(1), Icon: Repeat, tint: "bg-[#F1EAFE] text-[#6D28F2]" },
  ];

  if (data.events.length === 0) {
    return (
      <div className="mx-auto max-w-[96rem]">
        <EmptyState
          Icon={ChartPie}
          title="No analytics yet"
          text="Publish an event and start selling tickets. Revenue, ticket sales and attendance will be charted here."
          href="/dashboard/events/new"
          cta="Create an event"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[96rem] space-y-6">
      {/* On small screens the top bar has no room for these, so they sit here instead. */}
      <AnalyticsFilterControls idPrefix="analytics-page" className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 md:hidden" />

      <section aria-label="Summary" className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:max-[1399px]:grid-cols-2 min-[1400px]:grid-cols-4">
        {stats.map(({ label, value, Icon, card: bg, icon, delta }) => (
          <article key={label} className={`rounded-2xl p-5 ${bg}`}>
            <div className="flex items-center gap-4">
              <Icon aria-hidden className={`size-9 shrink-0 ${icon}`} strokeWidth={1.75} />
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-[#14122B]">{label}</h2>
                <p className="mt-1 whitespace-nowrap text-3xl font-extrabold tracking-tight text-[#14122B] min-[1400px]:text-2xl 2xl:text-3xl">{value}</p>
              </div>
            </div>
            <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-[#5B5B70]">
              <DeltaBadge delta={delta} />
              {delta === null ? (label === "Check-in Rate" ? "Of all tickets issued" : "No earlier period to compare") : "vs. previous period"}
            </p>
          </article>
        ))}
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <section aria-labelledby="rev-title" className={`${card} min-w-0`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="rev-title" className="text-xl font-extrabold text-[#14122B]">
              Revenue &amp; Ticket Sales
            </h2>
            <ul className="flex items-center gap-4 text-xs text-[#4A4862]" aria-label="Legend">
              <li className="flex items-center gap-1.5">
                <span aria-hidden className="size-2.5 rounded-full bg-[#6A12B8]" /> Revenue (₦)
              </li>
              <li className="flex items-center gap-1.5">
                <span aria-hidden className="size-2.5 rounded-full bg-[#B58CF3]" /> Tickets Sold
              </li>
            </ul>
          </div>
          <div className="mt-4">
            <RevenueChart buckets={a.buckets} />
          </div>
        </section>

        <section aria-labelledby="perf-title" className={`${card} min-w-0`}>
          <div className="flex items-center justify-between gap-3">
            <h2 id="perf-title" className="text-xl font-extrabold text-[#14122B]">
              Event Performance
            </h2>
            <Link href="/dashboard/events" className="inline-flex items-center gap-1.5 rounded text-sm font-bold text-[#6D28F2] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
              View All <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          {a.topEvents.length === 0 && <p className="mt-5 rounded-xl bg-[#FBF8FF] px-4 py-8 text-center text-sm text-[#5B5B70]">No sales in this period.</p>}
          <ul className="mt-5 space-y-5">
            {a.topEvents.map((e) => {
              const { Icon, gradient } = CATEGORY[e.category];
              return (
                <li key={e.slug} className="flex items-center gap-3">
                  <span aria-hidden className={`grid size-14 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white ${gradient}`}>
                    <Icon className="size-6" />
                  </span>
                  <p className="min-w-0 flex-1 text-sm font-bold leading-snug text-[#14122B]">{e.title}</p>
                  <div className="w-36 shrink-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="whitespace-nowrap text-sm font-extrabold text-[#14122B]">{formatNaira(e.revenue)}</p>
                      {e.rate !== null && <span className="rounded-full bg-[#D3F2E2] px-1.5 py-0.5 text-[11px] font-bold text-[#0B7A3B]">{e.rate}%</span>}
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-[#5B5B70]">
                      <span className="whitespace-nowrap">{e.sold.toLocaleString("en-US")} tickets</span>
                    </div>
                    {e.rate !== null && (
                      <div role="progressbar" aria-label={`${e.title} capacity sold`} aria-valuenow={e.rate} aria-valuemin={0} aria-valuemax={100} className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#EFE8FA]">
                        <div className="h-full rounded-full bg-[#6A12B8]" style={{ width: `${e.rate}%` }} />
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        <section aria-labelledby="mix-title" className={card}>
          <h2 id="mix-title" className="text-xl font-extrabold text-[#14122B]">
            Ticket Sales by Type
          </h2>
          {a.ticketMix.length === 0 ? (
            <p className="mt-5 rounded-xl bg-[#FBF8FF] px-4 py-8 text-center text-sm text-[#5B5B70]">No tickets sold in this period.</p>
          ) : (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-4">
            <Donut mix={a.ticketMix} total={a.tickets} />
            <ul className="min-w-[10rem] flex-1 space-y-3.5 text-sm">
              {a.ticketMix.map((m) => (
                <li key={m.key} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-[#14122B]">
                    <span aria-hidden className="size-2.5 rounded-full" style={{ background: MIX_COLORS[m.key] }} />
                    {m.label}
                  </span>
                  <span className="font-semibold text-[#4A4862]">{m.share}%</span>
                </li>
              ))}
            </ul>
          </div>
          )}
        </section>

        <section aria-labelledby="insights-title" className={card}>
          <h2 id="insights-title" className="text-xl font-extrabold text-[#14122B]">
            Attendee Insights
          </h2>
          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-6">
            {insights.map(({ label, value, Icon, tint }) => (
              <div key={label} className="flex items-center gap-3">
                <span aria-hidden className={`grid size-12 shrink-0 place-items-center rounded-xl ${tint}`}>
                  <Icon className="size-6" />
                </span>
                <div className="min-w-0">
                  <dd className="order-1 text-2xl font-extrabold leading-tight text-[#14122B]">{value}</dd>
                  <dt className="text-xs leading-snug text-[#5B5B70]">{label}</dt>
                </div>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  );
}
