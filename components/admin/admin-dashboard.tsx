"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUp, CalendarDays, Check, Clock, Coins, MapPin, Percent, Sparkles, Ticket, TriangleAlert, Users, X } from "lucide-react";

import { ADMIN_RANGES, type AdminRangeKey, type AdminStatKey } from "@/lib/admin-data";
import type { AdminDashboardData } from "@/lib/admin-queries-types";
import { formatNaira } from "@/lib/dashboard-data";
import { compactNaira } from "@/lib/sales-data";
import { SelectFilter } from "@/components/dashboard/select-filter";
import { cn } from "@/lib/utils";

import { ActivityChart } from "./activity-chart";

const STAT_ICON: Record<AdminStatKey, typeof Ticket> = { events: CalendarDays, users: Users, tickets: Ticket, revenue: Coins, fees: Percent };

const card = "rounded-2xl border border-[#EDE5FA] bg-white shadow-[0_8px_24px_-16px_rgba(62,10,120,0.25)]";

function StatCards({ range, data }: { range: AdminRangeKey; data: AdminDashboardData }) {
  const label = ADMIN_RANGES.find((r) => r.value === range)!.label.replace("Last ", "");
  return (
    <section aria-label="Platform summary" className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-5 sm:[&>article:last-child]:col-span-2 xl:[&>article:last-child]:col-span-1">
      {data.stats[range].map((s) => {
        const Icon = STAT_ICON[s.key];
        const up = s.delta !== null && s.delta >= 0;
        return (
          <article key={s.key} className={cn(card, "relative overflow-hidden p-5")}>
            <svg aria-hidden viewBox="0 0 120 90" className="pointer-events-none absolute -right-2 -bottom-2 w-28 text-[#F1EAFE]">
              <path d="M120 0C70 6 40 30 28 90H120Z" fill="currentColor" />
            </svg>
            <div className="relative flex items-center gap-3 2xl:gap-4">
              <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#F1EAFE] text-[#6A12B8] 2xl:size-14">
                <Icon className="size-6 2xl:size-7" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-medium text-[#4A4862]">{s.label}</h2>
                <p className="truncate text-2xl font-extrabold tracking-tight text-[#14122B] xl:text-xl 2xl:text-[1.65rem]">
                  {s.currency ? formatNaira(s.value) : s.value.toLocaleString("en-US")}
                </p>
              </div>
            </div>
            <p className="relative mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5B5B70]">
              {s.delta === null ? (
                <span>No earlier period to compare</span>
              ) : (
                <>
                  <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold", up ? "bg-[#D3F2E2] text-[#0B7A3B]" : "bg-[#FFE3E1] text-[#B42318]")}>
                    {up ? <ArrowUp className="size-3" aria-hidden /> : <ArrowDown className="size-3" aria-hidden />}
                    <span className="sr-only">{up ? "Up " : "Down "}</span>
                    {up ? "+" : ""}
                    {s.delta}%
                  </span>
                  <span>vs. previous {label.toLowerCase()}</span>
                </>
              )}
            </p>
          </article>
        );
      })}
    </section>
  );
}

function ActivityCard({ data }: { data: AdminDashboardData }) {
  const [range, setRange] = useState<AdminRangeKey>("30");
  return (
    <section aria-labelledby="activity-title" className={cn(card, "p-5 sm:p-6")}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 id="activity-title" className="text-xl font-extrabold text-[#14122B]">
          Platform Activity
        </h2>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <ul className="flex items-center gap-4 text-sm text-[#4A4862]" aria-label="Legend">
            <li className="flex items-center gap-2">
              <span aria-hidden className="size-3 rounded-full bg-[#6A12B8]" /> Ticket Sales
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden className="size-3 rounded-full bg-[#C084FC]" /> Orders
            </li>
          </ul>
          <div className="w-40">
            <SelectFilter
              idPrefix="activity"
              label="Activity range"
              Icon={CalendarDays}
              value={range}
              onChange={(v) => setRange(v as AdminRangeKey)}
              options={ADMIN_RANGES.map(({ value, label }) => ({ value, label }))}
            />
          </div>
        </div>
      </div>
      <div className="mt-4">
        <ActivityChart key={range} data={data.activity[range]} />
      </div>
    </section>
  );
}

function CategoryCard({ data }: { data: AdminDashboardData }) {
  const CATEGORY_SHARES = data.categories;
  const total = data.stats["30"][3].value;
  const R = 62;
  const C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <section aria-labelledby="category-title" className={cn(card, "p-5 sm:p-6")}>
      <h2 id="category-title" className="text-xl font-extrabold text-[#14122B]">
        Sales by Event Category (last 30 days)
      </h2>
      {CATEGORY_SHARES.length === 0 ? (
        <p className="mt-5 rounded-xl bg-[#FBF8FF] px-4 py-10 text-center text-sm text-[#5B5B70]">No ticket sales in the last 30 days.</p>
      ) : (
      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-6 xl:flex-col">
        <div className="relative size-48 shrink-0">
          <svg viewBox="0 0 160 160" aria-hidden className="size-full -rotate-90">
            {CATEGORY_SHARES.map((s) => {
              const len = (s.pct / 100) * C;
              const el = (
                <circle key={s.name} cx="80" cy="80" r={R} fill="none" stroke={s.color} strokeWidth="22" strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`} strokeDashoffset={-offset} />
              );
              offset += len;
              return el;
            })}
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="text-xl font-extrabold text-[#14122B]">{compactNaira(total)}</p>
              <p className="text-xs text-[#4A4862]">Ticket Revenue</p>
            </div>
          </div>
        </div>
        <ul className="min-w-[13rem] flex-1 space-y-3.5 xl:w-full xl:flex-none" aria-label="Revenue share by category">
          {CATEGORY_SHARES.map((s) => (
            <li key={s.name} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 text-sm">
              <span aria-hidden className="size-3 rounded-full" style={{ background: s.color }} />
              <span className="truncate font-medium text-[#14122B]">{s.name}</span>
              <span className="text-right text-[#4A4862]">{s.pct}%</span>
            </li>
          ))}
        </ul>
      </div>
      )}
    </section>
  );
}

const EVENT_STATUS: Record<string, string> = {
  Published: "bg-[#D3F2E2] text-[#0B7A3B]",
  Ongoing: "bg-[#FFF1D6] text-[#9A5B00]",
  Pending: "bg-[#FFF1D6] text-[#9A5B00]",
  Completed: "bg-[#E4EEFF] text-[#1D4FB8]",
  Cancelled: "bg-[#FFE3E1] text-[#B42318]",
  Draft: "bg-[#ECEBF2] text-[#4A4862]",
};

const viewAll =
  "inline-flex items-center gap-1.5 rounded-md text-sm font-bold text-[#6A12B8] outline-none hover:text-[#4A0B86] focus-visible:ring-2 focus-visible:ring-[#6D28F2]";

function RecentEvents({ data }: { data: AdminDashboardData }) {
  const recentEvents = data.recentEvents;
  return (
    <section aria-labelledby="recent-events-title" className={cn(card, "p-5 sm:p-6")}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="recent-events-title" className="text-xl font-extrabold text-[#14122B]">
          Recent Events
        </h2>
        <Link href="/admin/events" className={viewAll}>
          View All <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
      {recentEvents.length === 0 && <p className="mt-4 rounded-xl bg-[#FBF8FF] px-4 py-8 text-center text-sm text-[#5B5B70]">No events yet.</p>}
      <ul className="mt-3 divide-y divide-[#EDE5FA]">
        {recentEvents.map((e) => (
          <li key={e.id} className="flex items-center gap-4 py-3.5">
            <span aria-hidden className={`grid h-14 w-20 shrink-0 place-items-center rounded-lg bg-gradient-to-br p-1.5 text-center text-[0.7rem] leading-tight font-extrabold text-white ${e.gradient}`}>
              {e.short}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-[#14122B] sm:truncate">{e.name}</p>
              <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-0.5 text-sm text-[#5B5B70]">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="size-3.5" aria-hidden /> {e.date}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-3.5" aria-hidden /> {e.city}
                </span>
              </p>
            </div>
            <span className={cn("shrink-0 rounded-lg px-3 py-1.5 text-sm font-semibold", EVENT_STATUS[e.status])}>{e.status}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const ORDER_STATUS: Record<string, { cls: string; Icon: typeof Check }> = {
  Paid: { cls: "bg-[#E4F7EE] text-[#0B7A3B]", Icon: Check },
  Pending: { cls: "bg-[#FFF1D6] text-[#9A5B00]", Icon: Clock },
  Other: { cls: "bg-[#ECEBF2] text-[#4A4862]", Icon: X },
};

function RecentOrders({ data }: { data: AdminDashboardData }) {
  const recentOrders = data.recentOrders;
  return (
    <section aria-labelledby="recent-orders-title" className={cn(card, "p-5 sm:p-6")}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="recent-orders-title" className="text-xl font-extrabold text-[#14122B]">
          Recent Orders
        </h2>
        <Link href="/admin/orders" className={viewAll}>
          View All <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
      {recentOrders.length === 0 && <p className="mt-4 rounded-xl bg-[#FBF8FF] px-4 py-8 text-center text-sm text-[#5B5B70]">No orders yet.</p>}
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[34rem] text-left text-sm">
          <caption className="sr-only">Most recent orders</caption>
          <thead>
            <tr className="bg-[#F6F1FD] text-[#14122B]">
              {["Order ID", "Event", "Buyer", "Amount", "Status"].map((h, i) => (
                <th key={h} scope="col" className={cn("px-3 py-2.5 font-bold whitespace-nowrap", i === 0 && "rounded-l-lg", i === 4 && "rounded-r-lg")}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDE5FA]">
            {recentOrders.map((o) => {
              const { cls, Icon } = ORDER_STATUS[o.status];
              return (
                <tr key={o.id}>
                  <td className="px-3 py-3">
                    <span className="rounded-lg bg-[#F1EAFE] px-2.5 py-1.5 text-xs font-bold whitespace-nowrap text-[#5B1FD1]">{o.id}</span>
                  </td>
                  <td className="px-3 py-3 text-[#14122B]">{o.event}</td>
                  <td className="px-3 py-3 whitespace-nowrap text-[#14122B]">{o.buyer}</td>
                  <td className="px-3 py-3 font-bold whitespace-nowrap text-[#14122B]">{formatNaira(o.amount)}</td>
                  <td className="px-3 py-3">
                    <span className={cn("inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold", cls)}>
                      <Icon className="size-3.5" aria-hidden /> {o.status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function AdminDashboard({ data }: { data: AdminDashboardData }) {
  const [range, setRange] = useState<AdminRangeKey>("30");
  return (
    <div className="mx-auto max-w-[96rem] space-y-6">
      {data.pendingEvents > 0 && (
        <Link href="/admin/events" className="flex items-center justify-between gap-3 rounded-2xl border border-[#FFE0A8] bg-[#FFF8E8] px-5 py-3.5 text-sm font-semibold text-[#9A5B00] outline-none hover:bg-[#FFF1D6] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
          <span>
            {data.pendingEvents} {data.pendingEvents === 1 ? "event is" : "events are"} waiting for your review.
          </span>
          <span className="inline-flex items-center gap-1.5 font-bold">
            Review <ArrowRight className="size-4" aria-hidden />
          </span>
        </Link>
      )}
      <div className="flex justify-end">
        <div className="w-full sm:w-52">
          <SelectFilter
            idPrefix="admin"
            label="Date range"
            Icon={CalendarDays}
            value={range}
            onChange={(v) => setRange(v as AdminRangeKey)}
            options={ADMIN_RANGES.map(({ value, label }) => ({ value, label }))}
          />
        </div>
      </div>
      <StatCards range={range} data={data} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <ActivityCard data={data} />
        <CategoryCard data={data} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 min-[1400px]:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <RecentEvents data={data} />
        <RecentOrders data={data} />
      </div>
    </div>
  );
}
