"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Check, Clock, Download, Eye, Mail, Minus, MoreVertical, Search, ShoppingCart, Ticket, Undo2, Users, Wallet, X, type LucideIcon } from "lucide-react";

import { formatClock, formatNaira, formatShortDate } from "@/lib/dashboard-data";
import { downloadCsv } from "@/lib/csv";
import { dailySales, salesByType, salesStats, type SaleOrder, type SaleStatus, type Trend } from "@/lib/sales-data";
import { cn } from "@/lib/utils";

import { useDashboardData } from "./dashboard-data";

import { Avatar } from "./avatar";
import { EventSelect } from "./event-select";
import { Pagination } from "./pagination";
import { menuItemClass, PopoverMenu } from "./popover-menu";
import { SalesChart, SalesDonut } from "./sales-charts";
import { selectWrap } from "./select-filter";

const PAGE_SIZE = 8;
const RANGES = [
  { value: 7, label: "Last 7 Days" },
  { value: 14, label: "Last 14 Days" },
  { value: 30, label: "Last 30 Days" },
];

const STATUS: Record<SaleStatus, { style: string; Icon: LucideIcon }> = {
  Paid: { style: "bg-[#D3F2E2] text-[#0B7A3B]", Icon: Check },
  Pending: { style: "bg-[#FFF1D6] text-[#9A5B00]", Icon: Clock },
  Refunded: { style: "bg-[#EDEBF3] text-[#4A4862]", Icon: Undo2 },
};

function TrendLine({ trend }: { trend: Trend }) {
  const { direction, pct } = trend;
  const tone = direction === "up" ? "bg-[#D3F2E2] text-[#0B7A3B]" : direction === "down" ? "bg-[#FFE3E1] text-[#B42318]" : "bg-[#EDEBF3] text-[#4A4862]";
  const Icon = direction === "up" ? ArrowUp : direction === "down" ? ArrowDown : Minus;
  const text = pct === null ? (direction === "up" ? "New" : "No change") : `${pct > 0 ? "+" : pct < 0 ? "\u2212" : ""}${Math.abs(pct)}%`;
  return (
    <p className="mt-1.5 flex items-center gap-1.5 whitespace-nowrap text-xs text-[#4A4862]">
      <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold", tone)}>
        <Icon className="size-3" aria-hidden /> {text}
      </span>
      vs last 7 days
    </p>
  );
}

function StatCard({ label, Icon, children }: { label: string; Icon: LucideIcon; children: ReactNode }) {
  return (
    <article className="flex items-center gap-3 rounded-2xl border border-[#E4DAF6] bg-white p-4 sm:gap-4 sm:p-5">
      <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#F1EAFE] text-[#6D28F2] sm:size-14">
        <Icon className="size-6 sm:size-7" strokeWidth={1.75} />
      </span>
      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-[#14122B]">{label}</h3>
        {children}
      </div>
    </article>
  );
}

function exportOrders(title: string, rows: SaleOrder[]) {
  downloadCsv(
    "convena-sales-orders.csv",
    ["Order ID", "Buyer", "Email", "Event", "Ticket type", "Quantity", "Amount (NGN)", "Placed", "Status"],
    rows.map((o) => [o.id, o.buyer, o.email, title, o.ticketType, o.quantity, o.amount, `${formatShortDate(o.placedAt)} ${formatClock(o.placedAt)}`, o.status]),
  );
}

export function SalesOrders({ slug, onSlugChange }: { slug: string; onSlugChange: (slug: string) => void }) {
  const { ticketEvents, allEvents, salesBySlug, today } = useDashboardData();
  const entry = ticketEvents.find((t) => t.slug === slug)!;
  const event = allEvents.find((e) => e.slug === slug)!;
  const orders = useMemo(() => salesBySlug[slug] ?? [], [salesBySlug, slug]);
  const stats = useMemo(() => salesStats(orders, entry.types, today), [orders, entry, today]);
  const slices = useMemo(() => salesByType(orders, entry.types), [orders, entry]);

  const [days, setDays] = useState(7);
  const series = useMemo(() => dailySales(orders, days, today), [orders, days, today]);

  const [query, setQuery] = useState("");
  const [ticket, setTicket] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<Set<string>>(new Set());

  // A different event means a different list.
  useEffect(() => {
    setQuery("");
    setTicket("all");
    setStatus("all");
    setPage(1);
    setPicked(new Set());
  }, [slug]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (q && !(o.id.toLowerCase().includes(q) || o.buyer.toLowerCase().includes(q) || o.email.toLowerCase().includes(q))) return false;
      if (ticket !== "all" && o.ticketType !== ticket) return false;
      if (status !== "all" && o.status !== status) return false;
      return true;
    });
  }, [orders, query, ticket, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);

  function filtering<T>(setter: (v: T) => void) {
    return (v: T) => {
      setter(v);
      setPage(1);
      setPicked(new Set());
    };
  }

  const pageIds = rows.map((o) => o.id);
  const pickedOnPage = pageIds.filter((id) => picked.has(id)).length;
  const allBox = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (allBox.current) allBox.current.indeterminate = pickedOnPage > 0 && pickedOnPage < pageIds.length;
  });

  function toggle(id: string, on: boolean) {
    setPicked((p) => {
      const next = new Set(p);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }
  function togglePage(on: boolean) {
    setPicked((p) => {
      const next = new Set(p);
      for (const id of pageIds) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  const chosen = filtered.filter((o) => picked.has(o.id));
  const typeOptions = [{ value: "all", label: "All Tickets" }, ...entry.types.map((t) => ({ value: t.name, label: t.name }))];
  const statusOptions = [{ value: "all", label: "All Status" }, { value: "Paid", label: "Paid" }, { value: "Pending", label: "Pending" }, { value: "Refunded", label: "Refunded" }];
  const filterSelect = "h-11 w-full cursor-pointer appearance-none rounded-xl border border-[#E4DAF6] bg-white pl-3.5 pr-9 text-sm font-medium text-[#14122B] outline-none focus:border-[#6D28F2] focus:ring-2 focus:ring-[#6D28F2]/25";

  return (
    <>
      <div className="max-w-xl">
        <EventSelect slugs={ticketEvents.map((t) => t.slug)} value={slug} onChange={onSlugChange} />
      </div>

      <section aria-label={`Sales summary for ${event.title}`} className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:max-[1399px]:grid-cols-2 min-[1400px]:grid-cols-4">
        <StatCard label="Total Sales" Icon={Wallet}>
          <p className="mt-1 whitespace-nowrap text-2xl font-extrabold tracking-tight text-[#14122B] 2xl:text-3xl">{formatNaira(stats.totalSales)}</p>
          <TrendLine trend={stats.salesTrend} />
        </StatCard>
        <StatCard label="Tickets Sold" Icon={Ticket}>
          <p className="mt-1 whitespace-nowrap text-2xl font-extrabold tracking-tight text-[#14122B] 2xl:text-3xl">
            {stats.sold.toLocaleString("en-US")} <span className="text-base font-medium text-[#4A4862]">/ {stats.capacity.toLocaleString("en-US")}</span>
          </p>
          <div className="mt-2 flex items-center gap-3">
            <div role="progressbar" aria-label="Share of tickets sold" aria-valuenow={Math.round(stats.soldPct)} aria-valuemin={0} aria-valuemax={100} className="h-2 w-28 overflow-hidden rounded-full bg-[#EFE8FA]">
              <div className="h-full rounded-full bg-gradient-to-r from-[#6D28F2] to-[#B01DC9]" style={{ width: `${Math.min(100, stats.soldPct)}%` }} />
            </div>
            <span className="text-sm text-[#4A4862]">{stats.soldPct}%</span>
          </div>
        </StatCard>
        <StatCard label="Total Orders" Icon={ShoppingCart}>
          <p className="mt-1 whitespace-nowrap text-2xl font-extrabold tracking-tight text-[#14122B] 2xl:text-3xl">{stats.orders.toLocaleString("en-US")}</p>
          <TrendLine trend={stats.ordersTrend} />
        </StatCard>
        <StatCard label="Unique Buyers" Icon={Users}>
          <p className="mt-1 whitespace-nowrap text-2xl font-extrabold tracking-tight text-[#14122B] 2xl:text-3xl">{stats.buyers.toLocaleString("en-US")}</p>
          <TrendLine trend={stats.buyersTrend} />
        </StatCard>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 min-[1280px]:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section aria-labelledby="sot-title" className="min-w-0 rounded-2xl border border-[#E4DAF6] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="sot-title" className="text-xl font-extrabold text-[#14122B]">
              Sales Over Time
            </h2>
            <div className="relative">
              <label htmlFor="sales-range" className="sr-only">
                Time range
              </label>
              <select id="sales-range" value={days} onChange={(e) => setDays(Number(e.target.value))} className={cn(filterSelect, "h-10 w-40")}>
                {RANGES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <Chevron />
            </div>
          </div>
          <div className="mt-4">
            <SalesChart data={series} />
          </div>
        </section>

        <section aria-labelledby="sbt-title" className="min-w-0 rounded-2xl border border-[#E4DAF6] bg-white p-5 sm:p-6">
          <h2 id="sbt-title" className="text-xl font-extrabold text-[#14122B]">
            Sales by Ticket Type
          </h2>
          <div className="mt-5">
            <SalesDonut slices={slices} total={stats.totalSales} />
          </div>
        </section>
      </div>

      <section aria-labelledby="orders-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <h2 id="orders-title" className="mr-auto text-xl font-extrabold text-[#14122B]">
            Orders ({filtered.length.toLocaleString("en-US")})
          </h2>
          <form role="search" onSubmit={(e) => e.preventDefault()} className="w-full sm:w-72">
            <label htmlFor="so-search" className="sr-only">
              Search by order ID, name or email
            </label>
            <div className={selectWrap}>
              <Search className="size-4 shrink-0 text-[#5B5B70]" aria-hidden />
              <input id="so-search" type="search" value={query} onChange={(e) => filtering(setQuery)(e.target.value)} placeholder="Search by order ID, name or email…" className="w-0 min-w-0 flex-1 bg-transparent outline-none placeholder:text-[#8A86A0]" />
            </div>
          </form>
          <div className="relative w-[calc(50%-0.5rem)] sm:w-40">
            <label htmlFor="so-ticket" className="sr-only">
              Ticket type
            </label>
            <select id="so-ticket" value={ticket} onChange={(e) => filtering(setTicket)(e.target.value)} className={filterSelect}>
              {typeOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <Chevron />
          </div>
          <div className="relative w-[calc(50%-0.5rem)] sm:w-40">
            <label htmlFor="so-status" className="sr-only">
              Status
            </label>
            <select id="so-status" value={status} onChange={(e) => filtering(setStatus)(e.target.value)} className={filterSelect}>
              {statusOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <Chevron />
          </div>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => exportOrders(event.title, chosen.length ? chosen : filtered)}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#E4DAF6] bg-white px-4 text-sm font-bold text-[#5B1FD1] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="size-4" aria-hidden /> {chosen.length ? `Export Selected (${chosen.length})` : "Export Orders"}
          </button>
        </div>

        {chosen.length > 0 && (
          <p className="mt-3 flex items-center gap-3 rounded-xl bg-[#F1EAFE] px-3.5 py-2 text-sm font-semibold text-[#14122B]" aria-live="polite">
            {chosen.length} selected
            <button type="button" onClick={() => setPicked(new Set())} className="ml-auto flex items-center gap-1 rounded-lg px-2 py-1 text-[#5B1FD1] outline-none hover:bg-white focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
              <X className="size-4" aria-hidden /> Clear
            </button>
          </p>
        )}

        <div className="relative -mx-5 mt-4 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
          <table className="w-full min-w-[52rem] text-left text-sm">
            <caption className="sr-only">Orders for {event.title}, newest first</caption>
            <thead>
              <tr className="bg-[#F6F1FD] text-xs font-bold text-[#14122B]">
                <th scope="col" className="w-10 rounded-l-xl py-3 pl-4">
                  <input ref={allBox} type="checkbox" aria-label="Select all orders on this page" checked={rows.length > 0 && pickedOnPage === rows.length} disabled={rows.length === 0} onChange={(e) => togglePage(e.target.checked)} className="size-[18px] accent-[#6D28F2]" />
                </th>
                <th scope="col" className="px-3 py-3">Order ID</th>
                <th scope="col" className="px-3 py-3">Buyer</th>
                <th scope="col" className="px-3 py-3">Tickets</th>
                <th scope="col" className="px-3 py-3">Amount</th>
                <th scope="col" className="px-3 py-3">Status</th>
                <th scope="col" className="px-3 py-3">Date</th>
                <th scope="col" className="rounded-r-xl px-3 py-3 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE8FA]">
              {rows.map((o) => {
                const { style, Icon } = STATUS[o.status];
                return (
                  <tr key={o.id} className={picked.has(o.id) ? "bg-[#FBF8FF]" : undefined}>
                    <td className="py-3.5 pl-4">
                      <input type="checkbox" aria-label={`Select order ${o.id}`} checked={picked.has(o.id)} onChange={(e) => toggle(o.id, e.target.checked)} className="size-[18px] accent-[#6D28F2]" />
                    </td>
                    <th scope="row" className="px-3 py-3.5 font-normal">
                      <span className="whitespace-nowrap rounded-lg bg-[#F1EAFE] px-2.5 py-1.5 text-xs font-bold text-[#5B1FD1]">{o.id}</span>
                    </th>
                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={o.buyer} />
                        <div className="min-w-0">
                          <p className="whitespace-nowrap font-bold text-[#14122B]">{o.buyer}</p>
                          <p className="text-xs text-[#5B5B70]">{o.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 font-medium text-[#14122B]">
                      {o.ticketType} <span className="text-[#4A4862]">&times;{o.quantity}</span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 font-bold text-[#14122B]">{formatNaira(o.amount)}</td>
                    <td className="px-3 py-3.5">
                      <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold", style)}>
                        <Icon className="size-3.5" aria-hidden /> {o.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-[#4A4862]">
                      <p>{formatShortDate(o.placedAt)}</p>
                      <p>{formatClock(o.placedAt)}</p>
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex justify-end">
                        <PopoverMenu
                          label={`More actions for order ${o.id}`}
                          triggerClassName="grid size-9 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                          trigger={<MoreVertical className="size-[18px]" aria-hidden />}
                        >
                          <Link href={`/dashboard/orders/${o.id}`} className={menuItemClass}>
                            <Eye className="size-4" aria-hidden /> View order
                          </Link>
                          <a href={`mailto:${o.email}?subject=${encodeURIComponent(`Your Convena order ${o.id}`)}`} className={menuItemClass}>
                            <Mail className="size-4" aria-hidden /> Email buyer
                          </a>
                        </PopoverMenu>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {rows.length === 0 && (
          <div className="px-5 py-12 text-center">
            <p className="font-bold text-[#14122B]">No orders match your filters</p>
            <p className="mt-1 text-sm text-[#5B5B70]">Try a different search, ticket type or status.</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setTicket("all");
                setStatus("all");
                setPage(1);
              }}
              className="mt-4 rounded-xl border border-[#E4DAF6] px-4 py-2 text-sm font-semibold text-[#6D28F2] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
            >
              Clear filters
            </button>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#5B5B70]" aria-live="polite">
            {filtered.length === 0 ? "Showing 0 orders" : `Showing ${start + 1}\u2013${start + rows.length} of ${filtered.length.toLocaleString("en-US")} order${filtered.length === 1 ? "" : "s"}`}
          </p>
          <Pagination page={current} pages={pages} onChange={setPage} />
        </div>
      </section>
    </>
  );
}

function Chevron() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#5B5B70]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
