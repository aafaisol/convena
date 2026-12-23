"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Coins, Download, Eye, Layers, Mail, MoreVertical, Search, ShoppingCart, Tag, Ticket, Users } from "lucide-react";

import { formatClock, formatNaira, formatShortDate, type Order, type OrderStatus } from "@/lib/dashboard-data";
import { downloadCsv } from "@/lib/csv";
import { cn } from "@/lib/utils";

import { Avatar } from "./avatar";
import { useDashboardData } from "./dashboard-data";
import { EmptyState } from "./empty-state";
import { CATEGORY } from "./event-visuals";
import { Pagination } from "./pagination";
import { menuItemClass, PopoverMenu } from "./popover-menu";
import { SelectFilter, selectWrap } from "./select-filter";

const PAGE_SIZE = 6;

const STATUS_STYLE: Record<OrderStatus, string> = {
  Completed: "bg-[#D3F2E2] text-[#0B7A3B]",
  Pending: "bg-[#F1EAFE] text-[#5B1FD1]",
  Cancelled: "bg-[#FFE3E1] text-[#B42318]",
};

function exportCsv(rows: Order[], eventBySlug: Map<string, { title: string }>) {
  downloadCsv(
    "convena-orders.csv",
    ["Order ID", "Buyer", "Email", "Event", "Ticket type", "Quantity", "Amount (NGN)", "Placed", "Status"],
    rows.map((o) => [
      o.id,
      o.buyer,
      o.email,
      eventBySlug.get(o.eventSlug)?.title ?? o.eventSlug,
      o.ticketType,
      o.quantity,
      o.amount,
      `${formatShortDate(o.placedAt)} ${formatClock(o.placedAt)}`,
      o.status,
    ]),
  );
}

export function OrdersList() {
  const { orders, allEvents } = useDashboardData();
  const eventBySlug = useMemo(() => new Map(allEvents.map((e) => [e.slug, e])), [allEvents]);
  const [query, setQuery] = useState("");
  const [eventSlug, setEventSlug] = useState("all");
  const [ticketType, setTicketType] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  // Summary cards always describe every order, whatever the filters say.
  const summary = useMemo(() => {
    const paid = orders.filter((o) => o.status === "Completed");
    return {
      orders: orders.length,
      tickets: paid.reduce((n, o) => n + o.quantity, 0),
      revenue: paid.reduce((n, o) => n + o.amount, 0),
      buyers: new Set(orders.map((o) => o.email.toLowerCase())).size,
    };
  }, [orders]);

  const eventOptions = useMemo(
    () => [
      { value: "all", label: "All Events" },
      ...[...new Set(orders.map((o) => o.eventSlug))].map((slug) => ({ value: slug, label: eventBySlug.get(slug)?.title ?? slug })),
    ],
    [orders, eventBySlug],
  );
  const typeOptions = useMemo(
    () => [{ value: "all", label: "All Ticket Types" }, ...[...new Set(orders.flatMap((o) => o.ticketType.split(", ")))].sort().map((t) => ({ value: t, label: t }))],
    [orders],
  );
  const statusOptions = [
    { value: "all", label: "All Statuses" },
    { value: "Completed", label: "Completed" },
    { value: "Pending", label: "Pending" },
    { value: "Cancelled", label: "Cancelled" },
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders
      .filter((o) => {
        if (q && !(o.buyer.toLowerCase().includes(q) || o.email.toLowerCase().includes(q) || o.id.toLowerCase().includes(q))) return false;
        if (eventSlug !== "all" && o.eventSlug !== eventSlug) return false;
        if (ticketType !== "all" && !o.ticketType.split(", ").includes(ticketType)) return false;
        if (status !== "all" && o.status !== status) return false;
        return true;
      })
      .sort((a, b) => b.placedAt.localeCompare(a.placedAt));
  }, [orders, query, eventSlug, ticketType, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);

  function change<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setPage(1);
    };
  }

  const cards = [
    { label: "Total Orders", value: summary.orders.toLocaleString("en-US"), Icon: ShoppingCart, card: "bg-[#F1EAFE]", icon: "text-[#6D28F2]" },
    { label: "Total Tickets", value: summary.tickets.toLocaleString("en-US"), Icon: Ticket, card: "bg-[#FFEFE6]", icon: "text-[#F0524D]" },
    { label: "Total Revenue", value: formatNaira(summary.revenue), Icon: Coins, card: "bg-[#E4F7EE]", icon: "text-[#12A150]" },
    { label: "Unique Buyers", value: summary.buyers.toLocaleString("en-US"), Icon: Users, card: "bg-[#F1EAFE]", icon: "text-[#6D28F2]" },
  ];

  if (orders.length === 0) {
    return (
      <div className="mx-auto max-w-[96rem]">
        <EmptyState
          Icon={ShoppingCart}
          title="No orders yet"
          text="When people buy tickets to your events, their orders show up here."
          href="/dashboard/events"
          cta="View your events"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[96rem] space-y-6">
      <section aria-label="Order summary" className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:max-[1399px]:grid-cols-2 min-[1400px]:grid-cols-4">
        {cards.map(({ label, value, Icon, card, icon }) => (
          <article key={label} className={`flex items-center gap-4 rounded-2xl p-5 ${card}`}>
            <Icon aria-hidden className={`size-9 shrink-0 ${icon}`} strokeWidth={1.75} />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[#14122B]">{label}</h2>
              <p className="mt-1 whitespace-nowrap text-3xl font-extrabold tracking-tight text-[#14122B] min-[1400px]:text-2xl 2xl:text-3xl">{value}</p>
            </div>
          </article>
        ))}
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-3 lg:grid-cols-[minmax(0,1fr)_repeat(3,12.5rem)_auto]">
        <form role="search" onSubmit={(e) => e.preventDefault()} className="sm:col-span-3 lg:col-span-1">
          <label htmlFor="orders-search" className="sr-only">
            Search by name, email or order ID
          </label>
          <div className={selectWrap}>
            <Search className="size-4 shrink-0 text-[#5B5B70]" aria-hidden />
            <input
              id="orders-search"
              type="search"
              value={query}
              onChange={(e) => change(setQuery)(e.target.value)}
              placeholder="Search by name, email, or order ID…"
              className="w-0 min-w-0 flex-1 bg-transparent outline-none placeholder:text-[#8A86A0]"
            />
          </div>
        </form>
        <SelectFilter idPrefix="orders" label="Event" Icon={CalendarDays} value={eventSlug} onChange={change(setEventSlug)} options={eventOptions} />
        <SelectFilter idPrefix="orders" label="Ticket type" Icon={Tag} value={ticketType} onChange={change(setTicketType)} options={typeOptions} />
        <SelectFilter idPrefix="orders" label="Status" Icon={Layers} value={status} onChange={change(setStatus)} options={statusOptions} />
        <button
          type="button"
          onClick={() => exportCsv(filtered, eventBySlug)}
          disabled={filtered.length === 0}
          className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#E4DAF6] bg-white px-5 text-sm font-semibold text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-3 lg:col-span-1"
        >
          <Download className="size-4" aria-hidden /> Export
        </button>
      </div>

      <section aria-label="Orders" className="rounded-2xl border border-[#E4DAF6] bg-white">
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[62rem] text-left text-sm">
            <caption className="sr-only">Orders, newest first</caption>
            <thead>
              <tr className="bg-[#F6F1FD] text-xs font-bold text-[#14122B]">
                <th scope="col" className="rounded-tl-2xl px-4 py-3.5">Order ID</th>
                <th scope="col" className="px-3 py-3.5">Buyer</th>
                <th scope="col" className="px-3 py-3.5">Event</th>
                <th scope="col" className="px-3 py-3.5">Tickets</th>
                <th scope="col" className="px-3 py-3.5">Amount</th>
                <th scope="col" className="px-3 py-3.5">Date &amp; Time</th>
                <th scope="col" className="px-3 py-3.5">Status</th>
                <th scope="col" className="rounded-tr-2xl px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE8FA]">
              {rows.map((o) => {
                const event = eventBySlug.get(o.eventSlug)!;
                const { Icon, gradient } = CATEGORY[event.category];
                return (
                  <tr key={o.id}>
                    <th scope="row" className="px-4 py-4 font-normal">
                      <span className="whitespace-nowrap rounded-lg bg-[#F1EAFE] px-2.5 py-1.5 text-xs font-bold text-[#5B1FD1]">{o.id}</span>
                    </th>
                    <td className="px-3 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={o.buyer} />
                        <div className="min-w-0">
                          <p className="whitespace-nowrap font-bold text-[#14122B]">{o.buyer}</p>
                          <p className="text-xs text-[#5B5B70]">{o.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-4">
                      <div className="flex items-center gap-3">
                        <span aria-hidden className={`grid size-11 shrink-0 place-items-center rounded-lg bg-gradient-to-br text-white ${gradient}`}>
                          <Icon className="size-5" />
                        </span>
                        <div className="max-w-[10.5rem]">
                          <p className="font-bold leading-snug text-[#14122B]">{event.title}</p>
                          <p className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-xs text-[#5B5B70]">
                            <CalendarDays className="size-3.5" aria-hidden /> {formatShortDate(event.date)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-[#14122B]">
                      {o.quantity} × {o.ticketType}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 font-bold text-[#14122B]">{formatNaira(o.amount)}</td>
                    <td className="whitespace-nowrap px-3 py-4 text-[#4A4862]">
                      <p>{formatShortDate(o.placedAt)}</p>
                      <p>{formatClock(o.placedAt)}</p>
                    </td>
                    <td className="px-3 py-4">
                      <span className={cn("inline-block rounded-full px-3 py-1 text-xs font-bold", STATUS_STYLE[o.status])}>{o.status}</span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/dashboard/orders/${o.id}`}
                          aria-label={`View order ${o.id}`}
                          className="grid size-9 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                        >
                          <Eye className="size-[18px]" aria-hidden />
                        </Link>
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
          <div className="px-5 py-14 text-center">
            <p className="font-bold text-[#14122B]">No orders match your filters</p>
            <p className="mt-1 text-sm text-[#5B5B70]">Try a different search, event or status.</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setEventSlug("all");
                setTicketType("all");
                setStatus("all");
                setPage(1);
              }}
              className="mt-4 rounded-xl border border-[#E4DAF6] px-4 py-2 text-sm font-semibold text-[#6D28F2] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
            >
              Clear filters
            </button>
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#5B5B70]" aria-live="polite">
          {filtered.length === 0
            ? "Showing 0 orders"
            : `Showing ${start + 1}–${start + rows.length} of ${filtered.length.toLocaleString("en-US")} order${filtered.length === 1 ? "" : "s"}`}
        </p>
        <Pagination page={current} pages={pages} onChange={setPage} />
      </div>
    </div>
  );
}
