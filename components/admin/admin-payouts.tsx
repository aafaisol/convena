"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUp, CalendarDays, Check, CheckCircle2, Clock, Coins, Download, Layers, MoreVertical, RefreshCw, Search, Wallet, XCircle } from "lucide-react";

import { reviewBankAccount, reviewPayouts } from "@/app/actions/admin-review";
import { ADMIN_RANGES, type AdminRangeKey } from "@/lib/admin-data";
import type { PendingBank } from "@/lib/admin-queries-types";
import { CATEGORY_GRADIENT, DEFAULT_GRADIENT } from "@/lib/admin-events-data";
import { PAYOUT_STATUSES, type ManagedPayout, type PayoutStatus } from "@/lib/admin-payouts-data";
import { downloadCsv } from "@/lib/csv";
import { formatNaira } from "@/lib/dashboard-data";
import { Pagination } from "@/components/dashboard/pagination";
import { menuItemClass, PopoverMenu } from "@/components/dashboard/popover-menu";
import { SelectFilter, selectWrap } from "@/components/dashboard/select-filter";
import { cn } from "@/lib/utils";

import { ConfirmDialog } from "./confirm-dialog";
import { PayoutTrendChart } from "./payout-trend-chart";

const PER_PAGE_OPTIONS = [10, 25, 50, 100] as const;
const TIME_OPTIONS = [
  { value: "all", label: "All Time" },
  { value: "today", label: "Today" },
  { value: "last7", label: "Last 7 days" },
  { value: "last30", label: "Last 30 days" },
] as const;

const dateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const fmtDay = (day: string) => (day ? dateFmt.format(new Date(`${day}T00:00:00Z`)) : "Date not set");
const dayPlus = (base: string, days: number) => new Date(Date.parse(`${base}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

const card = "rounded-2xl border border-[#EDE5FA] bg-white shadow-[0_8px_24px_-16px_rgba(62,10,120,0.25)]";

const STATUS_STYLE: Record<PayoutStatus, { cls: string; Icon: typeof Check }> = {
  Paid: { cls: "bg-[#E4F7EE] text-[#0B7A3B]", Icon: Check },
  Pending: { cls: "bg-[#FFF1D6] text-[#9A5B00]", Icon: Clock },
  Processing: { cls: "bg-[#F1EAFE] text-[#6A12B8]", Icon: RefreshCw },
  Failed: { cls: "bg-[#FFE3E1] text-[#B42318]", Icon: XCircle },
};

const TABS: { value: "all" | PayoutStatus; label: string; Icon: typeof Check }[] = [
  { value: "all", label: "All Payouts", Icon: Wallet },
  { value: "Pending", label: "Pending", Icon: Clock },
  { value: "Processing", label: "Processing", Icon: RefreshCw },
  { value: "Paid", label: "Paid", Icon: CheckCircle2 },
  { value: "Failed", label: "Failed", Icon: XCircle },
];

function StatusBadge({ status }: { status: PayoutStatus }) {
  const { cls, Icon } = STATUS_STYLE[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap", cls)}>
      <Icon className="size-3.5" aria-hidden /> {status}
    </span>
  );
}

function Organizer({ p, compact = false }: { p: ManagedPayout; compact?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className={cn("size-9 shrink-0 place-items-center rounded-full bg-[#F1EAFE] text-xs font-extrabold text-[#6A12B8]", compact ? "hidden 2xl:grid" : "grid")}>
        {p.organizerInitials}
      </span>
      <span className="min-w-[6rem] font-bold text-[#14122B]">{p.organizer}</span>
    </span>
  );
}

function RowMenu({ p, onApprove, onReject, onPaid }: { p: ManagedPayout; onApprove: (p: ManagedPayout) => void; onReject: (p: ManagedPayout) => void; onPaid: (p: ManagedPayout) => void}) {
  return (
    <PopoverMenu
      label={`Actions for payout ${p.id}`}
      triggerClassName="grid size-9 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
      trigger={<MoreVertical className="size-5" aria-hidden />}
    >
      <Link href={`/admin/payouts/${p.id}`} className={menuItemClass}>
        View payout
      </Link>
      {p.status === "Pending" && (
        <>
          <button type="button" className={menuItemClass} onClick={() => onApprove(p)}>
            Approve payout
          </button>
          <button type="button" className={cn(menuItemClass, "text-[#B42318]")} onClick={() => onReject(p)}>
            Reject payout
          </button>
        </>
      )}
      {p.status === "Processing" && (
        <button type="button" className={menuItemClass} onClick={() => onPaid(p)}>
          Mark as paid
        </button>
      )}
    </PopoverMenu>
  );
}

function TrendCard({ items, today }: { items: ManagedPayout[]; today: string }) {
  const [range, setRange] = useState<AdminRangeKey>("30");
  return (
    <section aria-labelledby="payout-trend-title" className={cn(card, "p-5 sm:p-6")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="payout-trend-title" className="text-xl font-extrabold text-[#14122B]">
          Payout Trend
        </h2>
        <div className="w-40">
          <SelectFilter idPrefix="payout-trend" label="Trend range" Icon={CalendarDays} value={range} onChange={(v) => setRange(v as AdminRangeKey)} options={ADMIN_RANGES.map(({ value, label }) => ({ value, label }))} />
        </div>
      </div>
      <div className="mt-4">
        <PayoutTrendChart key={range} data={trend(items, today, ADMIN_RANGES.find((r) => r.value === range)!.days)} />
      </div>
    </section>
  );
}

const dayLabelOf = (iso: string) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

/** Gross requested per day, oldest first. */
function trend(items: ManagedPayout[], today: string, days: number) {
  const byDay = new Map<string, number>();
  for (const p of items) byDay.set(p.requestedAt, (byDay.get(p.requestedAt) ?? 0) + p.gross);
  return Array.from({ length: days }, (_, i) => {
    const d = dayPlus(today, i - days + 1);
    return { label: dayLabelOf(d), amount: byDay.get(d) ?? 0 };
  });
}

function BreakdownCard({ items }: { items: ManagedPayout[] }) {
  const live = items.filter((p) => p.status !== "Failed");
  const BREAKDOWN = [
    { name: "Organizer Earnings", value: live.reduce((n, p) => n + p.net, 0), color: "#6A12B8" },
    { name: "Convena Fees", value: live.reduce((n, p) => n + p.fee, 0), color: "#C084FC" },
  ];
  const R = 62;
  const C = 2 * Math.PI * R;
  const total = BREAKDOWN.reduce((s, b) => s + b.value, 0) || 1;
  let offset = 0;
  return (
    <section aria-labelledby="earnings-title" className={cn(card, "p-5 sm:p-6")}>
      <h2 id="earnings-title" className="text-xl font-extrabold text-[#14122B]">
        Earnings Breakdown
      </h2>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-6">
        <div className="relative size-44 shrink-0">
          <svg viewBox="0 0 160 160" aria-hidden className="size-full -rotate-90">
            {BREAKDOWN.map((b) => {
              const len = (b.value / total) * C;
              const el = <circle key={b.name} cx="80" cy="80" r={R} fill="none" stroke={b.color} strokeWidth="22" strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`} strokeDashoffset={-offset} />;
              offset += len;
              return el;
            })}
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="text-xl font-extrabold text-[#14122B]">{formatNaira(live.reduce((n, p) => n + p.gross, 0))}</p>
              <p className="text-xs text-[#4A4862]">Total Payouts</p>
            </div>
          </div>
        </div>
        <ul className="min-w-[14rem] flex-1 space-y-4" aria-label="Where payout money goes">
          {BREAKDOWN.map((b) => (
            <li key={b.name} className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-x-3 text-sm">
              <span aria-hidden className="size-3 rounded-full" style={{ background: b.color }} />
              <span className="truncate font-medium text-[#14122B]">{b.name}</span>
              <span className="text-right text-[#4A4862]">{((b.value / total) * 100).toFixed(1)}%</span>
              <span className="text-right font-semibold text-[#14122B]">{formatNaira(b.value)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function AdminPayouts({ initialQuery, payouts, today, pendingBanks, feeRate }: { initialQuery: string; payouts: ManagedPayout[]; today: string; pendingBanks: PendingBank[]; feeRate: number | null }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const BOUNDS = useMemo(() => ({ today, last7: dayPlus(today, -6), last30: dayPlus(today, -29) }), [today]);
  const organizerNames = useMemo(() => [...new Set(payouts.map((p) => p.organizer))].sort(), [payouts]);
  const [status, setStatus] = useState<"all" | PayoutStatus>("all");
  const [organizer, setOrganizer] = useState("all");
  const [time, setTime] = useState("all");
  const [query, setQuery] = useState(initialQuery);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState<number>(10);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState("");
  const [toReject, setToReject] = useState<ManagedPayout | null>(null);

  const items = payouts;

  const counts = useMemo(() => {
    const c: Record<"all" | PayoutStatus, number> = { all: items.length, Pending: 0, Processing: 0, Paid: 0, Failed: 0 };
    let pendingTotal = 0;
    for (const p of items) {
      c[p.status]++;
      if (p.status === "Pending") pendingTotal += p.net;
    }
    return { c, pendingTotal };
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((p) => {
      if (status !== "all" && p.status !== status) return false;
      if (organizer !== "all" && p.organizer !== organizer) return false;
      if (time === "today" && p.requestedAt < BOUNDS.today) return false;
      if (time === "last7" && p.requestedAt < BOUNDS.last7) return false;
      if (time === "last30" && p.requestedAt < BOUNDS.last30) return false;
      if (q && !`${p.id} ${p.organizer} ${p.eventTitle}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, BOUNDS, status, organizer, time, query]);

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
  const setStatusF = change(setStatus);
  const setOrganizerF = change(setOrganizer);
  const setTimeF = change(setTime);
  const setQueryF = change(setQuery);

  function move(p: ManagedPayout, change: "approve" | "paid" | "reject", message: string, reason?: string) {
    startTransition(async () => {
      const result = await reviewPayouts([p.id], change, reason);
      setNotice(result.ok ? (result.changed ? message : "Nothing changed. Someone may have updated this payout already.") : result.message);
      router.refresh();
    });
  }
  const actions = {
    onApprove: (p: ManagedPayout) => move(p, "approve", `Payout ${p.id} approved. ${formatNaira(p.net)} is ready to send to ${p.organizer}.`),
    onReject: setToReject,
    onPaid: (p: ManagedPayout) => move(p, "paid", `Payout ${p.id} marked as paid.`),
  };

  const pageIds = rows.map((p) => p.id);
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

  function exportCsv() {
    const list = selected.size ? items.filter((p) => selected.has(p.id)) : filtered;
    downloadCsv(
      "convena-payouts.csv",
      ["Reference", "Organizer", "Event", "Gross sales (NGN)", "Convena fee (NGN)", "Payout amount (NGN)", "Status", "Requested", "Payout date"],
      list.map((p) => [p.id, p.organizer, p.eventTitle, p.gross, p.fee, p.net, p.status, p.requestedAt, p.paidAt ?? ""]),
    );
  }

  const live = items.filter((p) => p.status !== "Failed");
  const statCards = [
    { label: "Total Payouts", value: formatNaira(live.reduce((n, p) => n + p.gross, 0)), pill: `${live.length} payout${live.length === 1 ? "" : "s"}`, up: false, Icon: Wallet, tile: "bg-[#F1EAFE] text-[#6A12B8]", blob: "text-[#F1EAFE]", pillCls: "bg-[#F1EAFE] text-[#5B1FD1]", suffix: "" },
    { label: "Organizer Earnings", value: formatNaira(live.reduce((n, p) => n + p.net, 0)), pill: `${counts.c.Paid} paid`, up: false, Icon: Layers, tile: "bg-[#F1EAFE] text-[#6A12B8]", blob: "text-[#F1EAFE]", pillCls: "bg-[#D3F2E2] text-[#0B7A3B]", suffix: "" },
    { label: "Convena Fees (Platform)", value: formatNaira(live.reduce((n, p) => n + p.fee, 0)), pill: feeRate === null ? "No payouts yet" : `${Math.round(feeRate * 1000) / 10}% of sales`, up: false, Icon: Coins, tile: "bg-[#FFF1D6] text-[#B86E00]", blob: "text-[#FFF1D6]", pillCls: "bg-[#FFF1D6] text-[#9A5B00]", suffix: "" },
    { label: "Pending Payouts", value: formatNaira(counts.pendingTotal), pill: `${counts.c.Pending} payout request${counts.c.Pending === 1 ? "" : "s"}`, up: false, Icon: Clock, tile: "bg-[#FFF1D6] text-[#B86E00]", blob: "text-[#FFF1D6]", pillCls: "bg-[#FFF1D6] text-[#9A5B00]", suffix: "" },
  ];
  const checkbox = "size-5 cursor-pointer rounded accent-[#6A12B8]";

  return (
    <div className="mx-auto max-w-[96rem] space-y-5">
      <BankReview banks={pendingBanks} />

      <section aria-label="Payout summary" className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map(({ label, value, pill, up, Icon, tile, blob, pillCls, suffix }) => (
          <article key={label} className={cn(card, "relative overflow-hidden p-5")}>
            <svg aria-hidden viewBox="0 0 120 90" className={cn("pointer-events-none absolute -right-2 -bottom-2 w-28", blob)}>
              <path d="M120 0C70 6 40 30 28 90H120Z" fill="currentColor" />
            </svg>
            <div className="relative flex items-center gap-3 2xl:gap-4">
              <span aria-hidden className={cn("grid size-12 shrink-0 place-items-center rounded-2xl xl:size-10 2xl:size-14", tile)}>
                <Icon className="size-6 xl:size-5 2xl:size-7" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-[#14122B] xl:text-[13px] 2xl:text-sm">{label}</h2>
                <p className="truncate text-2xl font-extrabold tracking-tight text-[#14122B] xl:text-xl 2xl:text-[1.65rem]">{value}</p>
              </div>
            </div>
            <p className="relative mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5B5B70]">
              <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold", pillCls)}>
                {up && <ArrowUp className="size-3" aria-hidden />}
                {up && <span className="sr-only">Up </span>}
                {pill}
              </span>
              {suffix}
            </p>
          </article>
        ))}
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <TrendCard items={items} today={today} />
        <BreakdownCard items={items} />
      </div>

      <nav aria-label="Filter payouts by status" className={cn(card, "overflow-x-auto p-2")}>
        <ul className="flex min-w-max items-center gap-1 sm:min-w-0">
          {TABS.map(({ value, label, Icon }) => {
            const active = status === value;
            return (
              <li key={value} className="flex-1">
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusF(value)}
                  className={cn(
                    "flex h-12 w-full items-center justify-center gap-2.5 rounded-xl px-5 text-base font-semibold whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#6D28F2]",
                    active ? "bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] text-white shadow-md" : "text-[#14122B] hover:bg-[#F6F1FD]",
                  )}
                >
                  <Icon className="size-5 shrink-0" aria-hidden />
                  {label}
                  <span className={cn("rounded-lg px-2 py-0.5 text-sm font-bold", active ? "bg-white/20 text-white" : "bg-[#F1EAFE] text-[#4A4862]")}>{counts.c[value].toLocaleString("en-US")}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <section aria-label="Payouts" className={cn(card, "p-4 sm:p-5")}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))_auto]">
          <div className={cn(selectWrap, "sm:col-span-2 lg:col-span-3 xl:col-span-1")}>
            <Search className="size-4 shrink-0 text-[#5B5B70]" aria-hidden />
            <label htmlFor="admin-payouts-q" className="sr-only">
              Search payouts
            </label>
            <input id="admin-payouts-q" type="search" value={query} onChange={(e) => setQueryF(e.target.value)} placeholder="Search payouts…" className="w-0 min-w-0 flex-1 bg-transparent outline-none placeholder:text-[#8A86A0]" />
          </div>
          <PlainSelect id="admin-payouts-organizer" label="Organizer" value={organizer} onChange={setOrganizerF} all="All Organizers" options={organizerNames.map((o) => ({ value: o, label: o }))} />
          <PlainSelect id="admin-payouts-status" label="Status" value={status} onChange={(v) => setStatusF(v as "all" | PayoutStatus)} all="All Statuses" options={PAYOUT_STATUSES.map((s) => ({ value: s, label: s }))} />
          <SelectFilter idPrefix="admin-payouts" label="Requested" Icon={CalendarDays} value={time} onChange={setTimeF} options={TIME_OPTIONS} />
          <button type="button" onClick={exportCsv} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#6A12B8] px-5 font-bold text-[#6A12B8] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
            <Download className="size-5" aria-hidden /> Export
          </button>
        </div>

        <p role="status" className={cn("mt-3 text-sm font-medium text-[#0B7A3B]", !notice && "sr-only")}>
          {notice}
        </p>

        {selected.size > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-[#F1EAFE] px-4 py-2.5 text-sm">
            <span className="font-bold text-[#14122B]">{selected.size} selected (Export downloads these)</span>
            <button type="button" onClick={() => setSelected(new Set())} className="rounded-md font-bold text-[#4A4862] outline-none hover:text-[#14122B] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
              Clear
            </button>
          </div>
        )}

        {rows.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-[#D9C9F5] px-6 py-14 text-center">
            <p className="text-lg font-bold text-[#14122B]">No payouts match your filters</p>
            <p className="mt-1 text-sm text-[#5B5B70]">Try a different search or clear a filter.</p>
          </div>
        ) : (
          <>
            <div className="mt-4 hidden min-[1400px]:block">
              <table className="w-full text-left text-[13px] lg:text-sm">
                <caption className="sr-only">Payouts to organizers</caption>
                <thead>
                  <tr className="bg-[#F6F1FD] align-middle text-[#14122B]">
                    <th scope="col" className="w-10 rounded-l-lg px-2 py-3">
                      <input
                        type="checkbox"
                        aria-label="Select all payouts on this page"
                        checked={allOnPage}
                        ref={(el) => {
                          if (el) el.indeterminate = someOnPage && !allOnPage;
                        }}
                        onChange={togglePage}
                        className={checkbox}
                      />
                    </th>
                    {["Reference", "Organizer", "Event", "Gross Sales", feeRate === null ? "Convena Fee" : `Convena Fee (${Math.round(feeRate * 1000) / 10}%)`, "Payout Amount", "Status", "Requested", "Payout Date"].map((h) => (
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
                  {rows.map((p) => (
                    <tr key={p.id} className={cn(selected.has(p.id) && "bg-[#FBF8FF]")}>
                      <td className="px-2 py-3">
                        <input type="checkbox" aria-label={`Select payout ${p.id}`} checked={selected.has(p.id)} onChange={() => toggleOne(p.id)} className={checkbox} />
                      </td>
                      <td className="px-2 py-3">
                        <Link href={`/admin/payouts/${p.id}`} className="rounded-lg bg-[#F1EAFE] px-2 py-1.5 text-xs font-bold whitespace-nowrap text-[#5B1FD1] outline-none hover:bg-[#E6DAFC] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
                          {p.id}
                        </Link>
                      </td>
                      <td className="px-2 py-3">
                        <Organizer p={p} compact />
                      </td>
                      <td className="px-2 py-3">
                        <div className="flex min-w-[8rem] items-center gap-2.5">
                          <span aria-hidden className={cn("hidden h-10 w-12 shrink-0 rounded-md bg-gradient-to-br 2xl:block", (CATEGORY_GRADIENT[p.eventCategory] ?? DEFAULT_GRADIENT))} />
                          <span className="min-w-0">
                            <span className="line-clamp-2 leading-snug font-bold text-[#14122B]">{p.eventTitle}</span>
                            <span className="mt-0.5 flex items-center gap-1.5 text-xs text-[#5B5B70]">
                              <CalendarDays className="size-3.5 shrink-0" aria-hidden /> {fmtDay(p.eventDate)}
                            </span>
                          </span>
                        </div>
                      </td>
                      <td className="px-2 py-3 font-bold whitespace-nowrap text-[#14122B]">{formatNaira(p.gross)}</td>
                      <td className="px-2 py-3 font-bold whitespace-nowrap text-[#14122B]">{formatNaira(p.fee)}</td>
                      <td className="px-2 py-3 font-bold whitespace-nowrap text-[#14122B]">{formatNaira(p.net)}</td>
                      <td className="px-2 py-3">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="px-2 py-3 text-[#14122B]">{fmtDay(p.requestedAt)}</td>
                      <td className="px-2 py-3 text-[#14122B]">{p.paidAt ? fmtDay(p.paidAt) : <span aria-label="Not paid yet">—</span>}</td>
                      <td className="px-2 py-3 text-right">
                        <RowMenu p={p} {...actions} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Phones get cards; the table needs more width than they have. */}
            <ul className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 min-[1400px]:hidden">
              {rows.map((p) => (
                <li key={p.id} className={cn("rounded-xl border p-4", selected.has(p.id) ? "border-[#6D28F2] bg-[#FBF8FF]" : "border-[#EDE5FA]")}>
                  <div className="flex items-start gap-3">
                    <input type="checkbox" aria-label={`Select payout ${p.id}`} checked={selected.has(p.id)} onChange={() => toggleOne(p.id)} className={cn(checkbox, "mt-2.5")} />
                    <div className="min-w-0 flex-1">
                      <Link href={`/admin/payouts/${p.id}`} className="inline-block rounded-lg bg-[#F1EAFE] px-2.5 py-1 text-xs font-bold text-[#5B1FD1] outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
                        {p.id}
                      </Link>
                      <div className="mt-2">
                        <Organizer p={p} />
                      </div>
                    </div>
                    <RowMenu p={p} {...actions} />
                  </div>
                  <p className="mt-3 text-sm font-bold text-[#14122B]">{p.eventTitle}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#5B5B70]">
                    <CalendarDays className="size-3.5" aria-hidden /> {fmtDay(p.eventDate)}
                  </p>
                  <div className="mt-3">
                    <StatusBadge status={p.status} />
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                    <div>
                      <dt className="text-xs text-[#5B5B70]">Gross sales</dt>
                      <dd className="font-bold">{formatNaira(p.gross)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#5B5B70]">Convena fee</dt>
                      <dd className="font-semibold">{formatNaira(p.fee)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#5B5B70]">Payout amount</dt>
                      <dd className="font-bold">{formatNaira(p.net)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#5B5B70]">Requested</dt>
                      <dd className="font-medium">{fmtDay(p.requestedAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#5B5B70]">Payout date</dt>
                      <dd className="font-medium">{p.paidAt ? fmtDay(p.paidAt) : "—"}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <p className="text-sm text-[#14122B]" aria-live="polite">
            {filtered.length === 0 ? "Showing 0 payouts" : `Showing ${(start + 1).toLocaleString("en-US")} – ${(start + rows.length).toLocaleString("en-US")} of ${filtered.length.toLocaleString("en-US")} payouts`}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <div className={cn(selectWrap, "h-10 w-36")}>
              <label className="sr-only" htmlFor="admin-payouts-per">
                Payouts per page
              </label>
              <select
                id="admin-payouts-per"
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

      <ConfirmDialog
        open={toReject !== null}
        title={`Reject payout ${toReject?.id ?? ""}?`}
        confirmLabel="Reject payout"
        onCancel={() => setToReject(null)}
        onConfirm={() => {
          if (toReject) move(toReject, "reject", `Payout ${toReject.id} rejected. The sales are released, so ${toReject.organizer} can request it again.`);
          setToReject(null);
        }}
      >
        {toReject ? `${formatNaira(toReject.net)} will not be sent to ${toReject.organizer}. The sales are released, so they can request it again.` : null}
      </ConfirmDialog>
    </div>
  );
}

function BankReview({ banks }: { banks: PendingBank[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  if (banks.length === 0 && !message) return null;

  function review(id: string, change: "verify" | "reject") {
    startTransition(async () => {
      const result = await reviewBankAccount(id, change);
      setMessage(result.ok ? (change === "verify" ? "Bank account verified. The organizer can now request payouts to it." : "Bank account rejected.") : result.message);
      router.refresh();
    });
  }

  return (
    <section aria-labelledby="bank-review-title" className={cn(card, "p-5 sm:p-6")}>
      <h2 id="bank-review-title" className="text-xl font-extrabold text-[#14122B]">
        Bank accounts to verify <span className="ml-1 rounded-lg bg-[#FFF1D6] px-2 py-0.5 text-sm font-bold text-[#9A5B00]">{banks.length}</span>
      </h2>
      <p className="mt-1 text-sm text-[#5B5B70]">Check the account name matches the organizer before you verify. Organizers can only withdraw to verified accounts.</p>
      <div role="status" aria-live="polite">
        {message && <p className="mt-3 rounded-xl bg-[#E4F7EE] px-3.5 py-2.5 text-sm font-medium text-[#0B7A3B]">{message}</p>}
      </div>
      {banks.length > 0 && (
        <ul className="mt-4 divide-y divide-[#EFE8FA]">
          {banks.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1">
                <p className="font-bold text-[#14122B]">
                  {b.bank} &middot; {b.number}
                </p>
                <p className="text-sm text-[#5B5B70]">
                  {b.holder} &middot; {b.organizer} &middot; added {b.requestedAt}
                </p>
              </div>
              <button type="button" disabled={pending} onClick={() => review(b.id, "reject")} className="h-10 rounded-xl border border-[#E4DAF6] px-4 text-sm font-bold text-[#B42318] outline-none hover:bg-[#FFF8F7] focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:opacity-60">
                Reject
              </button>
              <button type="button" disabled={pending} onClick={() => review(b.id, "verify")} className="h-10 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] px-4 text-sm font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:opacity-60">
                Verify
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Chevron() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="pointer-events-none absolute right-3 size-4 text-[#5B5B70]" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function PlainSelect({ id, label, value, onChange, all, options }: { id: string; label: string; value: string; onChange: (value: string) => void; all: string; options: readonly { value: string; label: string }[] }) {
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
