"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  Clock,
  Coins,
  CreditCard,
  Download,
  Ellipsis,
  Landmark,
  LayoutGrid,
  List,
  MoreVertical,
  Percent,
  Search,
  ShoppingCart,
  Smartphone,
  Ticket,
  Undo2,
  Wallet,
  XCircle,
} from "lucide-react";

import { ADMIN_RANGES, type AdminRangeKey } from "@/lib/admin-data";
import { CATEGORY_GRADIENT, DEFAULT_GRADIENT } from "@/lib/admin-events-data";
import {
  ORDER_STATUSES,
  type ManagedOrder,
  type OrderStatus,
  type OrderTrendPoint,
  type PaymentMethod,
} from "@/lib/admin-orders-data";
import { downloadCsv } from "@/lib/csv";
import { formatNaira } from "@/lib/dashboard-data";
import type { AdminOrdersData } from "@/lib/admin-queries-types";
import { AdminEmpty } from "./admin-empty";
import { Pagination } from "@/components/dashboard/pagination";
import { menuItemClass, PopoverMenu } from "@/components/dashboard/popover-menu";
import { SelectFilter, selectWrap } from "@/components/dashboard/select-filter";
import { cn } from "@/lib/utils";

import { OrderTrendChart } from "./order-trend-chart";

const PER_PAGE_OPTIONS = [5, 10, 25, 50] as const;

const STATUS_STYLE: Record<OrderStatus, { cls: string; Icon: typeof Check }> = {
  Paid: { cls: "bg-[#E4F7EE] text-[#0B7A3B]", Icon: Check },
  Pending: { cls: "bg-[#FFF1D6] text-[#9A5B00]", Icon: Clock },
  Failed: { cls: "bg-[#FFE3E1] text-[#B42318]", Icon: XCircle },
  Refunded: { cls: "bg-[#ECEBF2] text-[#4A4862]", Icon: Undo2 },
};

const METHOD_ICON: Record<string, typeof Check> = {
  Paystack: CreditCard,
  "Bank Transfer": Landmark,
  USSD: Smartphone,
  Wallet: Wallet
};

const TIME_OPTIONS = [
  { value: "all", label: "All Time" },
  { value: "today", label: "Today" },
  { value: "last7", label: "Last 7 days" },
  { value: "last30", label: "Last 30 days" },
] as const;

const dateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const timeFmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" });
const at = (iso: string) => new Date(`${iso}:00Z`);
const fmtDate = (iso: string) => dateFmt.format(at(iso));
const fmtTime = (iso: string) => timeFmt.format(at(iso));
const boundsFor = (today: string) => {
  const dayPlus = (days: number) => new Date(Date.parse(`${today}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
  return { today, last7: dayPlus(-6), last30: dayPlus(-29) };
};

const card = "rounded-2xl border border-[#EDE5FA] bg-white shadow-[0_8px_24px_-16px_rgba(62,10,120,0.25)]";

function StatusBadge({ status }: { status: OrderStatus }) {
  const { cls, Icon } = STATUS_STYLE[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap", cls)}>
      <Icon className="size-3.5" aria-hidden /> {status}
    </span>
  );
}

function Method({ method }: { method: PaymentMethod }) {
  const Icon = METHOD_ICON[method] ?? Ellipsis;
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <Icon className="size-4 shrink-0 text-[#4A4862]" aria-hidden /> {method}
    </span>
  );
}

function Buyer({ o }: { o: ManagedOrder }) {
  return (
    <span className="flex min-w-[10rem] items-center gap-2.5">
      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-[#F1EAFE] text-xs font-extrabold text-[#6A12B8]">
        {o.initials}
      </span>
      <span className="min-w-0">
        <span className="block font-bold text-[#14122B]">{o.buyer}</span>
        <span className="block max-w-[11rem] truncate text-xs text-[#5B5B70]" title={o.email}>
          {o.email}
        </span>
      </span>
    </span>
  );
}

function RowMenu({ o }: { o: ManagedOrder }) {
  return (
    <PopoverMenu
      label={`Actions for order ${o.id}`}
      triggerClassName="grid size-9 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
      trigger={<MoreVertical className="size-5" aria-hidden />}
    >
      <Link href={`/admin/orders/${o.id}`} className={menuItemClass}>
        View order
      </Link>
    </PopoverMenu>
  );
}

function TrendCard({ trend }: { trend: Record<AdminRangeKey, OrderTrendPoint[]> }) {
  const [range, setRange] = useState<AdminRangeKey>("30");
  return (
    <section aria-labelledby="order-trend-title" className={cn(card, "p-5 sm:p-6")}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 id="order-trend-title" className="text-xl font-extrabold text-[#14122B]">
          Order Trend
        </h2>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <ul className="flex items-center gap-4 text-sm text-[#4A4862]" aria-label="Legend">
            <li className="flex items-center gap-2">
              <span aria-hidden className="size-3 rounded-full bg-[#6A12B8]" /> Orders
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden className="size-3 rounded-full bg-[#DCC6FB]" /> Revenue
            </li>
          </ul>
          <div className="w-40">
            <SelectFilter idPrefix="order-trend" label="Trend range" Icon={CalendarDays} value={range} onChange={(v) => setRange(v as AdminRangeKey)} options={ADMIN_RANGES.map(({ value, label }) => ({ value, label }))} />
          </div>
        </div>
      </div>
      <div className="mt-4">
        <OrderTrendChart key={range} data={trend[range]} />
      </div>
    </section>
  );
}

function MethodsCard({ total, shares }: { total: number; shares: { name: string; pct: number; color: string }[] }) {
  const R = 62;
  const C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <section aria-labelledby="methods-title" className={cn(card, "p-5 sm:p-6")}>
      <h2 id="methods-title" className="text-xl font-extrabold text-[#14122B]">
        Orders by Payment Method
      </h2>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-6 xl:flex-col">
        <div className="relative size-48 shrink-0">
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
              <p className="text-xs text-[#4A4862]">Total Orders</p>
            </div>
          </div>
        </div>
        <ul className="min-w-[13rem] flex-1 space-y-3.5 xl:w-full xl:flex-none" aria-label="Share of orders by payment method">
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

const DAYMS = 86_400_000;
const METHOD_COLORS = ["#6A12B8", "#C084FC", "#F472B6", "#FDBA9B", "#FDE68A"];
const dayOf = (placedAt: string) => placedAt.slice(0, 10);
const dayNo = (d: string) => Math.floor(Date.parse(`${d}T00:00:00Z`) / DAYMS);
const pct = (cur: number, prev: number) => (prev > 0 ? Math.round(((cur - prev) / prev) * 1000) / 10 : null);

function buildTrend(orders: ManagedOrder[], today: string, days: number): OrderTrendPoint[] {
  const t = dayNo(today);
  const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  const out: OrderTrendPoint[] = Array.from({ length: days }, (_, i) => ({ label: fmt.format(new Date((t - days + 1 + i) * DAYMS)), orders: 0, revenue: 0 }));
  for (const o of orders) {
    if (o.status !== "Paid") continue;
    const i = dayNo(dayOf(o.placedAt)) - (t - days + 1);
    if (i >= 0 && i < days) {
      out[i].orders += 1;
      out[i].revenue += o.amount;
    }
  }
  return out;
}

export function AdminOrders({ initialQuery, data }: { initialQuery: string; data: AdminOrdersData }) {
  const BOUNDS = useMemo(() => boundsFor(data.today), [data.today]);
  const ORDER_EVENTS = useMemo(() => [...new Map(data.orders.map((o) => [o.eventId, o.eventTitle])).entries()].map(([id, title]) => ({ id, title })), [data.orders]);
  const PAYMENT_METHODS = useMemo(() => [...new Set(data.orders.map((o) => o.method))], [data.orders]);
  const [event, setEvent] = useState("all");
  const [method, setMethod] = useState("all");
  const [status, setStatus] = useState("all");
  const [time, setTime] = useState("all");
  const [query, setQuery] = useState(initialQuery);
  const [view, setView] = useState<"list" | "grid">("list");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState<number>(5);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState("");

  const items = data.orders;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((o) => {
      if (event !== "all" && o.eventId !== event) return false;
      if (method !== "all" && o.method !== method) return false;
      if (status !== "all" && o.status !== status) return false;
      const day = o.placedAt.slice(0, 10);
      if (time === "today" && day < BOUNDS.today) return false;
      if (time === "last7" && day < BOUNDS.last7) return false;
      if (time === "last30" && day < BOUNDS.last30) return false;
      if (q && !`${o.id} ${o.buyer} ${o.email} ${o.eventTitle}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, event, method, status, time, query]);

  const pages = Math.max(1, Math.ceil(filtered.length / perPage));
  const current = Math.min(page, pages);
  const start = (current - 1) * perPage;
  const rows = filtered.slice(start, start + perPage);

  function change<T>(set: (value: T) => void) {
    return (value: T) => {
      set(value);
      setPage(1);
      setSelected(new Set());
      setNotice("");
    };
  }
  const setEventF = change(setEvent);
  const setMethodF = change(setMethod);
  const setStatusF = change(setStatus);
  const setTimeF = change(setTime);
  const setQueryF = change(setQuery);

  const pageIds = rows.map((o) => o.id);
  const allOnPage = rows.length > 0 && pageIds.every((id) => selected.has(id));
  const someOnPage = pageIds.some((id) => selected.has(id));
  function togglePage() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allOnPage) pageIds.forEach((id) => next.delete(id));
      else pageIds.forEach((id) => next.add(id));
      return next;
    });
  }
  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const selectedRows = items.filter((o) => selected.has(o.id));

  function exportCsv() {
    const list = selectedRows.length ? selectedRows : filtered;
    downloadCsv(
      "convena-orders.csv",
      ["Order ID", "Buyer", "Email", "Event", "Tickets", "Amount (NGN)", "Payment method", "Status", "Placed at"],
      list.map((o) => [o.id, o.buyer, o.email, o.eventTitle, o.tickets, o.amount, o.method, o.status, o.placedAt.replace("T", " ")]),
    );
  }

  const totals = useMemo(() => {
    const t = dayNo(data.today);
    const win = (o: ManagedOrder, from: number, to: number) => {
      const d = dayNo(dayOf(o.placedAt));
      return d >= from && d <= to;
    };
    const sum = (list: ManagedOrder[]) => {
      const paid = list.filter((o) => o.status === "Paid");
      return { orders: list.length, tickets: paid.reduce((n, o) => n + o.tickets, 0), revenue: paid.reduce((n, o) => n + o.amount, 0), fees: paid.reduce((n, o) => n + (o.fee ?? 0), 0) };
    };
    return { all: sum(items), cur: sum(items.filter((o) => win(o, t - 29, t))), prev: sum(items.filter((o) => win(o, t - 59, t - 30))) };
  }, [items, data.today]);
  const statCards = [
    { label: "Total Orders", value: totals.all.orders.toLocaleString("en-US"), delta: pct(totals.cur.orders, totals.prev.orders), Icon: ShoppingCart },
    { label: "Tickets Sold", value: totals.all.tickets.toLocaleString("en-US"), delta: pct(totals.cur.tickets, totals.prev.tickets), Icon: Ticket },
    { label: "Total Revenue", value: formatNaira(totals.all.revenue), delta: pct(totals.cur.revenue, totals.prev.revenue), Icon: Coins },
    { label: "Platform Fees", value: formatNaira(totals.all.fees), delta: pct(totals.cur.fees, totals.prev.fees), Icon: Percent },
  ];
  const trend = useMemo(() => ({ "7": buildTrend(items, data.today, 7), "30": buildTrend(items, data.today, 30), "90": buildTrend(items, data.today, 90) }), [items, data.today]);
  const shares = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of items) counts.set(o.method, (counts.get(o.method) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name, n], i) => ({ name, pct: Math.round((n / (items.length || 1)) * 1000) / 10, color: METHOD_COLORS[i % METHOD_COLORS.length] }));
  }, [items]);
  const checkbox = "size-5 cursor-pointer rounded accent-[#6A12B8]";

  if (items.length === 0) return <AdminEmpty Icon={ShoppingCart} title="No orders yet" text="Orders appear here as soon as people buy tickets. Nothing has been bought on Convena so far." />;

  return (
    <div className="mx-auto max-w-[96rem] space-y-5">
      <section aria-label="Order summary" className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map(({ label, value, delta, Icon }) => (
          <article key={label} className={cn(card, "relative overflow-hidden p-5")}>
            <svg aria-hidden viewBox="0 0 120 90" className="pointer-events-none absolute -right-2 -bottom-2 w-28 text-[#F1EAFE]">
              <path d="M120 0C70 6 40 30 28 90H120Z" fill="currentColor" />
            </svg>
            <div className="relative flex items-center gap-3 2xl:gap-4">
              <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#F1EAFE] text-[#6A12B8] 2xl:size-14">
                <Icon className="size-6 2xl:size-7" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-[#14122B]">{label}</h2>
                <p className="truncate text-2xl font-extrabold tracking-tight text-[#14122B] xl:text-xl 2xl:text-[1.65rem]">{value}</p>
              </div>
            </div>
            <p className="relative mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5B5B70]">
              {delta === null ? (
                "No earlier orders to compare with"
              ) : (
                <>
                  <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold", delta >= 0 ? "bg-[#D3F2E2] text-[#0B7A3B]" : "bg-[#FFE3E1] text-[#B42318]")}>
                    {delta >= 0 ? <ArrowUp className="size-3" aria-hidden /> : <ArrowDown className="size-3" aria-hidden />}
                    <span className="sr-only">{delta >= 0 ? "Up " : "Down "}</span>
                    {delta >= 0 ? "+" : ""}
                    {delta}%
                  </span>
                  last 30 days vs. the 30 before
                </>
              )}
            </p>
          </article>
        ))}
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <TrendCard trend={trend} />
        <MethodsCard total={items.length} shares={shares} />
      </div>

      <section aria-label="Orders" className={cn(card, "p-4 sm:p-5")}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,1fr))_auto]">
          <div className={cn(selectWrap, "sm:col-span-2 lg:col-span-3 xl:col-span-1")}>
            <Search className="size-4 shrink-0 text-[#5B5B70]" aria-hidden />
            <label htmlFor="admin-orders-q" className="sr-only">
              Search orders
            </label>
            <input
              id="admin-orders-q"
              type="search"
              value={query}
              onChange={(e) => setQueryF(e.target.value)}
              placeholder="Search orders…"
              className="w-0 min-w-0 flex-1 bg-transparent outline-none placeholder:text-[#8A86A0]"
            />
          </div>
          <PlainSelect id="admin-orders-event" label="Event" value={event} onChange={setEventF} all="All Events" options={ORDER_EVENTS.map((e) => ({ value: e.id, label: `${e.title} (${e.id})` }))} />
          <PlainSelect id="admin-orders-method" label="Payment method" value={method} onChange={setMethodF} all="All Payment Methods" options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))} />
          <PlainSelect id="admin-orders-status" label="Status" value={status} onChange={setStatusF} all="All Statuses" options={ORDER_STATUSES.map((s) => ({ value: s, label: s }))} />
          <SelectFilter idPrefix="admin-orders" label="Placed" Icon={CalendarDays} value={time} onChange={setTimeF} options={TIME_OPTIONS} />
          <div role="group" aria-label="View" className="flex h-11 items-center gap-1 rounded-xl border border-[#E4DAF6] p-1">
            {(
              [
                ["list", List, "List view"],
                ["grid", LayoutGrid, "Grid view"],
              ] as const
            ).map(([value, Icon, label]) => (
              <button
                key={value}
                type="button"
                aria-label={label}
                aria-pressed={view === value}
                onClick={() => setView(value)}
                className={cn(
                  "grid h-9 w-11 place-items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2]",
                  view === value ? "bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] text-white" : "text-[#4A4862] hover:bg-[#F1EAFE]",
                )}
              >
                <Icon className="size-5" aria-hidden />
              </button>
            ))}
          </div>
        </div>

        <p role="status" className={cn("mt-3 text-sm font-medium text-[#0B7A3B]", !notice && "sr-only")}>
          {notice}
        </p>

        {selected.size > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-[#F1EAFE] px-4 py-2.5 text-sm">
            <span className="font-bold text-[#14122B]">{selected.size} selected</span>
            <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-lg border border-[#D9C9F5] bg-white px-3 py-1.5 font-bold text-[#6A12B8] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
              <Download className="size-4" aria-hidden /> Export CSV
            </button>
            <button type="button" onClick={() => setSelected(new Set())} className="rounded-md font-bold text-[#4A4862] outline-none hover:text-[#14122B] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
              Clear
            </button>
          </div>
        )}

        {rows.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-[#D9C9F5] px-6 py-14 text-center">
            <p className="text-lg font-bold text-[#14122B]">No orders match your filters</p>
            <p className="mt-1 text-sm text-[#5B5B70]">Try a different search or clear a filter.</p>
          </div>
        ) : (
          <>
            {view === "list" && (
              <div className="mt-4 hidden overflow-x-auto md:block">
                <table className="w-full min-w-[62rem] text-left text-sm">
                  <caption className="sr-only">Orders on Convena</caption>
                  <thead>
                    <tr className="bg-[#F6F1FD] text-[#14122B]">
                      <th scope="col" className="w-12 rounded-l-lg px-3 py-3">
                        <input
                          type="checkbox"
                          aria-label="Select all orders on this page"
                          checked={allOnPage}
                          ref={(el) => {
                            if (el) el.indeterminate = someOnPage && !allOnPage;
                          }}
                          onChange={togglePage}
                          className={checkbox}
                        />
                      </th>
                      {["Order ID", "Buyer", "Event", "Tickets", "Amount", "Payment Method", "Status", "Date & Time"].map((h) => (
                        <th key={h} scope="col" className="px-2 py-3 font-bold">
                          {h}
                        </th>
                      ))}
                      <th scope="col" className="rounded-r-lg px-2 py-3 text-right font-bold">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDE5FA]">
                    {rows.map((o) => (
                      <tr key={o.id} className={cn(selected.has(o.id) && "bg-[#FBF8FF]")}>
                        <td className="px-3 py-3">
                          <input type="checkbox" aria-label={`Select order ${o.id}`} checked={selected.has(o.id)} onChange={() => toggleOne(o.id)} className={checkbox} />
                        </td>
                        <td className="px-2 py-3">
                          <Link href={`/admin/orders/${o.id}`} className="rounded-lg bg-[#F1EAFE] px-2.5 py-1.5 text-xs font-bold whitespace-nowrap text-[#5B1FD1] outline-none hover:bg-[#E6DAFC] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
                            {o.id}
                          </Link>
                        </td>
                        <td className="px-2 py-3">
                          <Buyer o={o} />
                        </td>
                        <td className="px-2 py-3">
                          <div className="flex min-w-[8rem] items-center gap-2.5">
                            <span aria-hidden className={cn("hidden h-8 w-11 shrink-0 rounded-md bg-gradient-to-br 2xl:block", (CATEGORY_GRADIENT[o.eventCategory] ?? DEFAULT_GRADIENT))} />
                            <span className="line-clamp-2 leading-snug text-[#14122B]">{o.eventTitle}</span>
                          </div>
                        </td>
                        <td className="px-2 py-3 font-bold text-[#14122B]">{o.tickets}</td>
                        <td className="px-2 py-3 font-bold whitespace-nowrap text-[#14122B]">{formatNaira(o.amount)}</td>
                        <td className="px-2 py-3">
                          <Method method={o.method} />
                        </td>
                        <td className="px-2 py-3">
                          <StatusBadge status={o.status} />
                        </td>
                        <td className="px-2 py-3 whitespace-nowrap text-[#14122B]">
                          {fmtDate(o.placedAt)}
                          <br />
                          <span className="text-xs text-[#5B5B70]">{fmtTime(o.placedAt)}</span>
                        </td>
                        <td className="px-2 py-3 text-right">
                          <RowMenu o={o} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {/* Phones always get cards; the table needs more width than they have. */}
            <ul className={cn("mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-3", view === "list" && "md:hidden")}>
              {rows.map((o) => (
                <li key={o.id} className={cn("rounded-xl border p-4", selected.has(o.id) ? "border-[#6D28F2] bg-[#FBF8FF]" : "border-[#EDE5FA]")}>
                  <div className="flex items-start gap-3">
                    <input type="checkbox" aria-label={`Select order ${o.id}`} checked={selected.has(o.id)} onChange={() => toggleOne(o.id)} className={cn(checkbox, "mt-2.5")} />
                    <div className="min-w-0 flex-1">
                      <Link href={`/admin/orders/${o.id}`} className="inline-block rounded-lg bg-[#F1EAFE] px-2.5 py-1 text-xs font-bold text-[#5B1FD1] outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
                        {o.id}
                      </Link>
                      <p className="mt-2 font-bold text-[#14122B]">{o.buyer}</p>
                      <p className="truncate text-xs text-[#5B5B70]">{o.email}</p>
                    </div>
                    <RowMenu o={o} />
                  </div>
                  <p className="mt-3 text-sm text-[#14122B]">{o.eventTitle}</p>
                  <div className="mt-3">
                    <StatusBadge status={o.status} />
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                    <div>
                      <dt className="text-xs text-[#5B5B70]">Amount</dt>
                      <dd className="font-bold">{formatNaira(o.amount)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#5B5B70]">Tickets</dt>
                      <dd className="font-semibold">{o.tickets}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#5B5B70]">Payment</dt>
                      <dd className="font-medium">
                        <Method method={o.method} />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#5B5B70]">Placed</dt>
                      <dd className="font-medium">
                        {fmtDate(o.placedAt)}, {fmtTime(o.placedAt)}
                      </dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <p className="text-sm text-[#14122B]" aria-live="polite">
            {filtered.length === 0
              ? "Showing 0 orders"
              : `Showing ${(start + 1).toLocaleString("en-US")} – ${(start + rows.length).toLocaleString("en-US")} of ${filtered.length.toLocaleString("en-US")} orders`}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <div className={cn(selectWrap, "h-10 w-36")}>
              <label className="sr-only" htmlFor="admin-orders-per">
                Orders per page
              </label>
              <select
                id="admin-orders-per"
                value={perPage}
                onChange={(e) => {
                  setPerPage(Number(e.target.value));
                  setPage(1);
                }}
                className="w-full min-w-0 cursor-pointer appearance-none bg-transparent pr-6 outline-none"
              >
                {PER_PAGE_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n} per page
                  </option>
                ))}
              </select>
              <Chevron />
            </div>
            <Pagination page={current} pages={pages} onChange={setPage} />
          </div>
        </div>
      </section>

    </div>
  );
}

function Chevron() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="pointer-events-none absolute right-3 size-4 text-[#5B5B70]" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function PlainSelect({
  id,
  label,
  value,
  onChange,
  all,
  options,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  all: string;
  options: readonly { value: string; label: string }[];
}) {
  return (
    <div className={selectWrap}>
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="w-full min-w-0 cursor-pointer appearance-none bg-transparent pr-6 outline-none">
        <option value="all">{all}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Chevron />
    </div>
  );
}
