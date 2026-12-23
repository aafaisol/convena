"use client";

import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  CalendarDays,
  ChevronRight,
  Clock,
  Download,
  FileText,
  GraduationCap,
  Info,
  Layers,
  LayoutGrid,
  Mic,
  Music,
  RefreshCw,
  ShoppingCart,
  Star,
  Ticket,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";

import { ADMIN_RANGES, type AdminRangeKey } from "@/lib/admin-data";
import type { AdminReportsData } from "@/lib/admin-queries-types";
import { AdminEmpty } from "./admin-empty";
import { downloadCsv } from "@/lib/csv";
import { formatNaira } from "@/lib/dashboard-data";
import { selectWrap } from "@/components/dashboard/select-filter";
import { cn } from "@/lib/utils";

import { ReportTrendChart } from "./report-trend-chart";

const card = "rounded-2xl border border-[#EDE5FA] bg-white shadow-[0_8px_24px_-16px_rgba(62,10,120,0.25)]";

const TABS = [
  { value: "overview", label: "Overview", Icon: BarChart3 },
  { value: "sales", label: "Sales", Icon: ShoppingCart },
  { value: "events", label: "Events", Icon: CalendarDays },
  { value: "organizers", label: "Organizers", Icon: UserCog },
  { value: "attendees", label: "Attendees", Icon: Users },
  { value: "payouts", label: "Payouts", Icon: Wallet },
  { value: "custom", label: "Custom Reports", Icon: FileText },
] as const;
type TabKey = (typeof TABS)[number]["value"];

const CATEGORY_ICONS = [Music, GraduationCap, Mic, Star, Users, LayoutGrid];

const QUICK_REPORTS: { tab: TabKey; title: string; text: string; Icon: typeof Ticket }[] = [
  { tab: "sales", title: "Sales Report", text: "Ticket sales and revenue analysis", Icon: Ticket },
  { tab: "events", title: "Event Report", text: "Event performance and insights", Icon: CalendarDays },
  { tab: "attendees", title: "Attendee Report", text: "Attendance and check-in data", Icon: Users },
  { tab: "payouts", title: "Payout Report", text: "Organizer payouts and settlements", Icon: Wallet },
];

function Chevron() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="pointer-events-none absolute right-3 size-4 text-[#5B5B70]" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

/** The period select (showing the date span) and the Export Report button. Rendered in the top bar on wide screens and above the tabs on narrow ones. */
function Controls({ range, onRange, onExport, className, spans }: { spans: Record<AdminRangeKey, string>; range: AdminRangeKey; onRange: (r: AdminRangeKey) => void; onExport: () => void; className?: string }) {
  const id = useId();
  return (
    <div className={cn("items-center gap-3", className)}>
      <div className={cn(selectWrap, "h-11 min-w-0 basis-full sm:basis-0 flex-1 xl:w-[17.5rem] xl:flex-none")}>
        <CalendarDays className="size-5 shrink-0 text-[#6A12B8]" aria-hidden />
        <label htmlFor={id} className="sr-only">
          Report period
        </label>
        <select id={id} value={range} onChange={(e) => onRange(e.target.value as AdminRangeKey)} className="w-full min-w-0 cursor-pointer appearance-none bg-transparent pr-6 text-sm font-medium outline-none">
          {ADMIN_RANGES.map((r) => (
            <option key={r.value} value={r.value}>
              {spans[r.value as AdminRangeKey]}
            </option>
          ))}
        </select>
        <Chevron />
      </div>
      <button
        type="button"
        onClick={onExport}
        className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] px-4 text-sm font-bold text-white shadow-md outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2"
      >
        <Download className="size-4" aria-hidden /> Export Report
      </button>
    </div>
  );
}

function DonutCard({ total, shares }: { total: number; shares: { name: string; pct: number; color: string }[] }) {
  const R = 62;
  const C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <section aria-labelledby="tickets-type-title" className={cn(card, "p-5 sm:p-6")}>
      <h2 id="tickets-type-title" className="text-xl font-extrabold text-[#14122B]">
        Tickets by Type
      </h2>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-6">
        <div className="relative size-44 shrink-0">
          <svg viewBox="0 0 160 160" aria-hidden className="size-full -rotate-90">
            {shares.map((s) => {
              const len = (s.pct / 100) * C;
              const el = <circle key={s.name} cx="80" cy="80" r={R} fill="none" stroke={s.color} strokeWidth="22" strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`} strokeDashoffset={-offset} />;
              offset += len;
              return el;
            })}
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="text-xl font-extrabold text-[#14122B]">{total.toLocaleString("en-US")}</p>
              <p className="text-xs text-[#4A4862]">Tickets Sold</p>
            </div>
          </div>
        </div>
        <ul className="min-w-[11rem] flex-1 space-y-3.5" aria-label="Share of tickets sold by type">
          {shares.map((s) => (
            <li key={s.name} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 text-sm">
              <span aria-hidden className="size-3 rounded-full" style={{ background: s.color }} />
              <span className="truncate font-medium text-[#14122B]">{s.name}</span>
              <span className="text-right text-[#4A4862]">{s.pct}%</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function IconTile({ children }: { children: ReactNode }) {
  return (
    <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
      {children}
    </span>
  );
}

export function AdminReports({ data }: { data: AdminReportsData }) {
  const [range, setRange] = useState<AdminRangeKey>("30");
  const [tab, setTab] = useState<TabKey>("overview");
  const [metric, setMetric] = useState<"revenue" | "tickets">("revenue");
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const metricId = useId();

  // The top bar has an empty slot for this page's controls.
  useEffect(() => {
    setSlot(document.getElementById("admin-topbar-actions"));
  }, []);

  const r = data.ranges[range];
  const stats = r.stats;
  const categories = r.categories;
  const money = r.money;
  const spans = { "7": data.ranges["7"].span, "30": data.ranges["30"].span, "90": data.ranges["90"].span } as Record<AdminRangeKey, string>;
  const series = r.trend[metric];


  function exportReport() {
    const rows: (string | number)[][] = [
      ["Summary", "Total Revenue (NGN)", stats.revenue.value],
      ["Summary", "Tickets Sold", stats.tickets.value],
      ["Summary", "Total Attendees", stats.attendees.value],
      ["Summary", "Total Events", stats.events.value],
      ...data.ticketShares.map((s): (string | number)[] => ["Tickets by type (%)", s.name, s.pct]),
      ...categories.map((c): (string | number)[] => ["Revenue by event category (NGN)", c.name, c.amount]),
      ["Financial summary (NGN)", "Gross Sales", money.gross],
      ["Financial summary (NGN)", "Convena Fee", money.fee],
      ["Financial summary (NGN)", "Organizer Earnings", money.earnings],
      ["Financial summary (NGN)", "Total Payouts", money.payouts],
      ["Financial summary (NGN)", "Pending Payouts", money.pending],
      ...r.trend.revenue.map((p): (string | number)[] => ["Daily revenue (NGN)", p.label, p.value]),
      ...r.trend.tickets.map((p): (string | number)[] => ["Daily tickets sold", p.label, p.value]),
    ];
    downloadCsv(`convena-report-${range}-days.csv`, ["Section", "Item", "Value"], rows);
  }

  const statCards = [
    { label: "Total Revenue", value: formatNaira(stats.revenue.value), delta: stats.revenue.delta, Icon: Ticket },
    { label: "Tickets Sold", value: stats.tickets.value.toLocaleString("en-US"), delta: stats.tickets.delta, Icon: Layers },
    { label: "Total Attendees", value: stats.attendees.value.toLocaleString("en-US"), delta: stats.attendees.delta, Icon: Users },
    { label: "Total Events", value: stats.events.value.toLocaleString("en-US"), delta: stats.events.delta, Icon: CalendarDays },
  ];
  const maxCategory = Math.max(1, ...categories.map((c) => c.amount));
  const summary = [
    { label: "Gross Sales", value: money.gross, Icon: Wallet },
    { label: "Convena Fee", value: money.fee, Icon: Layers },
    { label: "Organizer Earnings", value: money.earnings, Icon: Users },
    { label: "Total Payouts", value: money.payouts, Icon: RefreshCw },
    { label: "Pending Payouts", value: money.pending, Icon: Clock },
  ];
  const controls = (className: string) => <Controls spans={spans} range={range} onRange={setRange} onExport={exportReport} className={className} />;

  return (
    <div className="mx-auto max-w-[96rem] space-y-5">
      {slot && createPortal(controls("flex"), slot)}
      <div className="xl:hidden">{controls("flex flex-wrap")}</div>

      <nav aria-label="Report type" className={cn(card, "overflow-x-auto p-2")}>
        <ul className="flex min-w-max items-center gap-1">
          {TABS.map(({ value, label, Icon }) => {
            const active = tab === value;
            return (
              <li key={value}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTab(value)}
                  className={cn(
                    "flex h-12 items-center justify-center gap-2.5 rounded-xl px-5 text-base font-semibold whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#6D28F2]",
                    active ? "bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] text-white shadow-md" : "text-[#14122B] hover:bg-[#F6F1FD]",
                  )}
                >
                  <Icon className="size-5 shrink-0" aria-hidden />
                  {label}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {tab !== "overview" ? (
        <section className={cn(card, "px-6 py-16 text-center")}>
          <h2 className="text-xl font-extrabold text-[#14122B]">{TABS.find((t) => t.value === tab)!.label} reports</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#5B5B70]">This report view hasn&rsquo;t been built yet. The overview has the platform-wide numbers for the period you picked.</p>
          <button type="button" onClick={() => setTab("overview")} className="mt-5 rounded-xl border border-[#6A12B8] px-5 py-2.5 text-sm font-bold text-[#6A12B8] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
            Back to Overview
          </button>
        </section>
      ) : (
        <>
          <section aria-label="Report summary" className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statCards.map(({ label, value, delta, Icon }) => (
              <article key={label} className={cn(card, "relative overflow-hidden p-5")}>
                <svg aria-hidden viewBox="0 0 120 90" className="pointer-events-none absolute -right-2 -bottom-2 w-28 text-[#F1EAFE]">
                  <path d="M120 0C70 6 40 30 28 90H120Z" fill="currentColor" />
                </svg>
                <div className="relative flex items-center gap-3 2xl:gap-4">
                  <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#F1EAFE] text-[#6A12B8] xl:size-10 2xl:size-14">
                    <Icon className="size-6 xl:size-5 2xl:size-7" strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-[#14122B]">{label}</h2>
                    <p className="truncate text-2xl font-extrabold tracking-tight text-[#14122B] xl:text-xl 2xl:text-[1.65rem]">{value}</p>
                  </div>
                </div>
                <p className="relative mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5B5B70]">
                  {delta === null ? (
                    "No earlier period to compare with"
                  ) : (
                    <>
                      <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold", delta >= 0 ? "bg-[#D3F2E2] text-[#0B7A3B]" : "bg-[#FFE3E1] text-[#B42318]")}>
                        {delta >= 0 ? <ArrowUp className="size-3" aria-hidden /> : <ArrowDown className="size-3" aria-hidden />}
                        <span className="sr-only">{delta >= 0 ? "Up " : "Down "}</span>
                        {delta >= 0 ? "+" : ""}
                        {delta}%
                      </span>
                      vs. previous period
                    </>
                  )}
                </p>
              </article>
            ))}
          </section>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <section aria-labelledby="report-trend-title" className={cn(card, "p-5 sm:p-6")}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="report-trend-title" className="text-xl font-extrabold text-[#14122B]">
                  {metric === "revenue" ? "Revenue Trend" : "Tickets Trend"}
                </h2>
                <div className={cn(selectWrap, "h-10 w-44")}>
                  <label htmlFor={metricId} className="sr-only">
                    Trend metric
                  </label>
                  <select id={metricId} value={metric} onChange={(e) => setMetric(e.target.value as "revenue" | "tickets")} className="w-full min-w-0 cursor-pointer appearance-none bg-transparent pr-6 outline-none">
                    <option value="revenue">Revenue</option>
                    <option value="tickets">Tickets Sold</option>
                  </select>
                  <Chevron />
                </div>
              </div>
              <div className="mt-4">
                <ReportTrendChart key={`${range}-${metric}`} data={series} kind={metric === "revenue" ? "naira" : "count"} noun={metric === "revenue" ? "revenue (naira)" : "tickets sold"} />
              </div>
            </section>
            <DonutCard total={data.ticketShareTotal} shares={data.ticketShares} />
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            <section aria-labelledby="category-title" className={cn(card, "p-5 sm:p-6")}>
              <h2 id="category-title" className="text-xl font-extrabold text-[#14122B]">
                Revenue by Event Category
              </h2>
              {categories.length === 0 && <p className="mt-5 text-sm text-[#5B5B70]">No paid sales in this period yet.</p>}
              <ul className="mt-5 space-y-4">
                {categories.map((c, i) => {
                  const Icon = CATEGORY_ICONS[i % CATEGORY_ICONS.length];
                  return (
                    <li key={c.name} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 sm:grid-cols-[auto_6.5rem_minmax(0,1fr)_auto]">
                      <IconTile>
                        <Icon className="size-5" strokeWidth={1.75} />
                      </IconTile>
                      <span className="truncate font-medium text-[#14122B]">{c.name}</span>
                      <span className="order-3 col-span-3 h-3 overflow-hidden rounded-full bg-[#F1EAFE] sm:order-none sm:col-span-1">
                        <span
                          className="block h-full rounded-full"
                          style={{ width: `${(c.amount / maxCategory) * 100}%`, background: `linear-gradient(90deg, #6A12B8, ${i < 2 ? "#8E3BE0" : i < 4 ? "#B15CF2" : "#D08CFA"})` }}
                        />
                      </span>
                      <span className="text-right text-sm whitespace-nowrap sm:text-base">
                        <span className="font-bold text-[#14122B]">{formatNaira(c.amount)}</span> <span className="text-xs text-[#5B5B70]">({c.pct.toFixed(1)}%)</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section aria-labelledby="financial-title" className={cn(card, "p-5 sm:p-6")}>
              <h2 id="financial-title" className="flex items-center gap-2 text-xl font-extrabold text-[#14122B]">
                Platform Financial Summary
                <span
                  tabIndex={0}
                  role="img"
                  aria-label="The fee is what Convena kept from the sales in this period. Payouts lag sales, so total payouts can be lower than organizer earnings."
                  title="The fee is what Convena kept from the sales in this period. Payouts lag sales, so total payouts can be lower than organizer earnings."
                  className="rounded-full text-[#6A12B8] outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                >
                  <Info className="size-5" aria-hidden />
                </span>
              </h2>
              <dl className="mt-3 divide-y divide-[#EDE5FA]">
                {summary.map(({ label, value, Icon }) => (
                  <div key={label} className="flex items-center gap-3 py-3">
                    <IconTile>
                      <Icon className="size-5" strokeWidth={1.75} />
                    </IconTile>
                    <dt className="min-w-0 flex-1 font-medium text-[#14122B]">{label}</dt>
                    <dd className="text-lg font-extrabold text-[#14122B]">{formatNaira(value)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>

          <section aria-labelledby="quick-title">
            <h2 id="quick-title" className="mb-3 text-xl font-extrabold text-[#14122B]">
              Quick Reports
            </h2>
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {QUICK_REPORTS.map(({ tab: target, title, text, Icon }) => (
                <li key={title}>
                  <button
                    type="button"
                    onClick={() => setTab(target)}
                    className={cn(card, "flex w-full items-center gap-4 p-4 text-left outline-none transition-colors hover:bg-[#FBF8FF] focus-visible:ring-2 focus-visible:ring-[#6D28F2]")}
                  >
                    <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
                      <Icon className="size-6" strokeWidth={1.75} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold text-[#14122B]">{title}</span>
                      <span className="block text-sm text-[#5B5B70]">{text}</span>
                    </span>
                    <ChevronRight className="size-5 shrink-0 text-[#6A12B8]" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
