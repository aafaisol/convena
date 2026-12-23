"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Ban,
  Briefcase,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  CircleDashed,
  Clock,
  Download,
  LayoutGrid,
  List,
  MoreVertical,
  Plus,
  Search,
  User,
  Users,
} from "lucide-react";

import { reviewOrganizers } from "@/app/actions/admin-review";
import { joinedBounds } from "@/lib/admin-bounds";
import {
  ACCOUNT_TYPES,
  ORGANIZER_STATUSES,
  type AccountType,
  type ManagedOrganizer,
  type OrganizerStatus,
} from "@/lib/admin-organizers-data";
import { downloadCsv } from "@/lib/csv";
import { formatNaira } from "@/lib/dashboard-data";
import { Pagination } from "@/components/dashboard/pagination";
import { menuItemClass, PopoverMenu } from "@/components/dashboard/popover-menu";
import { SelectFilter, selectWrap } from "@/components/dashboard/select-filter";
import { cn } from "@/lib/utils";

import { ConfirmDialog } from "./confirm-dialog";

const PER_PAGE_OPTIONS = [10, 25, 50] as const;

const STATUS_STYLE: Record<OrganizerStatus, { cls: string; Icon: typeof Check }> = {
  Verified: { cls: "bg-[#E4F7EE] text-[#0B7A3B]", Icon: Check },
  Pending: { cls: "bg-[#FFF1D6] text-[#9A5B00]", Icon: Clock },
  Suspended: { cls: "bg-[#FFE3E1] text-[#B42318]", Icon: Ban },
  Unverified: { cls: "bg-[#ECEBF2] text-[#4A4862]", Icon: CircleDashed },
};

const TYPE_STYLE: Record<AccountType, { cls: string; Icon: typeof Check }> = {
  Organization: { cls: "bg-[#F1EAFE] text-[#5B1FD1]", Icon: Building2 },
  Business: { cls: "bg-[#E8EBFF] text-[#3B3FD6]", Icon: Briefcase },
  Individual: { cls: "bg-[#F1EFF7] text-[#4A4862]", Icon: User },
};

const TABS: { value: "all" | OrganizerStatus; label: string; Icon: typeof Check }[] = [
  { value: "all", label: "All Organizers", Icon: Users },
  { value: "Verified", label: "Verified", Icon: CheckCircle2 },
  { value: "Pending", label: "Pending", Icon: Clock },
  { value: "Suspended", label: "Suspended", Icon: Ban },
];

const TIME_OPTIONS = [
  { value: "all", label: "All Time" },
  { value: "last30", label: "Joined in last 30 days" },
  { value: "last90", label: "Joined in last 90 days" },
  { value: "last365", label: "Joined in last 12 months" },
  { value: "year", label: "Joined this year" },
] as const;

const dateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const fmtDate = (iso: string) => dateFmt.format(new Date(`${iso}T00:00:00Z`));

function StatusBadge({ status }: { status: OrganizerStatus }) {
  const { cls, Icon } = STATUS_STYLE[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap", cls)}>
      <Icon className="size-3.5" aria-hidden /> {status}
    </span>
  );
}

function TypeChip({ type }: { type: AccountType }) {
  const { cls, Icon } = TYPE_STYLE[type];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap", cls)}>
      <Icon className="size-3.5" aria-hidden /> {type}
    </span>
  );
}

/** Initials tile for organizations and businesses, a person icon for individuals. */
function Mark({ o }: { o: ManagedOrganizer }) {
  if (o.type === "Individual") {
    return (
      <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
        <User className="size-6" fill="currentColor" />
      </span>
    );
  }
  let h = 0;
  for (const ch of o.id) h = (h * 31 + ch.charCodeAt(0)) % 997;
  const dark = h % 4 !== 0;
  return (
    <span
      aria-hidden
      className={cn("grid size-11 shrink-0 place-items-center rounded-xl text-sm font-extrabold", dark ? "bg-gradient-to-br from-[#3E0A78] to-[#6A12B8] text-white" : "bg-[#E9DDFB] text-[#4A1A9A]")}
    >
      {o.initials}
    </span>
  );
}

type Action = { id: string; name: string; to: OrganizerStatus; message: string };

function RowMenu({ o, onApply, onSuspend }: { o: ManagedOrganizer; onApply: (a: Action) => void; onSuspend: (o: ManagedOrganizer) => void }) {
  return (
    <PopoverMenu
      label={`Actions for ${o.name}`}
      triggerClassName="grid size-9 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
      trigger={<MoreVertical className="size-5" aria-hidden />}
    >
      <Link href={`/admin/organizers/${o.id}`} className={menuItemClass}>
        View profile
      </Link>
      {(o.status === "Pending" || o.status === "Unverified") && (
        <button type="button" className={menuItemClass} onClick={() => onApply({ id: o.id, name: o.name, to: "Verified", message: `${o.name} verified.` })}>
          Verify account
        </button>
      )}
      {(o.status === "Verified" || o.status === "Pending") && (
        <button type="button" className={cn(menuItemClass, "text-[#B42318]")} onClick={() => onSuspend(o)}>
          Suspend
        </button>
      )}
      {o.status === "Suspended" && (
        <button
          type="button"
          className={menuItemClass}
          onClick={() => onApply({ id: o.id, name: o.name, to: "Pending", message: `${o.name} reinstated and queued for re-verification.` })}
        >
          Reinstate
        </button>
      )}
    </PopoverMenu>
  );
}

export function AdminOrganizers({ initialQuery, organizers, today }: { initialQuery: string; organizers: ManagedOrganizer[]; today: string }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [status, setStatus] = useState<"all" | OrganizerStatus>("all");
  const [type, setType] = useState("all");
  const [query, setQuery] = useState(initialQuery);
  const [time, setTime] = useState("all");
  const [view, setView] = useState<"list" | "grid">("list");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState<number>(10);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState("");
  const [toSuspend, setToSuspend] = useState<ManagedOrganizer | null>(null);

  const items = organizers;

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: items.length };
    for (const s of ORGANIZER_STATUSES) c[s] = 0;
    for (const o of items) c[o.status]++;
    return c;
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const b = joinedBounds(today);
    return items.filter((o) => {
      if (status !== "all" && o.status !== status) return false;
      if (type !== "all" && o.type !== type) return false;
      if (time === "last30" && o.joined < b.ago30) return false;
      if (time === "last90" && o.joined < b.ago90) return false;
      if (time === "last365" && o.joined < b.ago365) return false;
      if (time === "year" && o.joined < b.yearStart) return false;
      if (q && !`${o.name} ${o.email} ${o.id}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, today, status, type, time, query]);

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
  const setTypeF = change(setType);
  const setQueryF = change(setQuery);
  const setTimeF = change(setTime);

  function run(ids: string[], change: "verify" | "suspend" | "reinstate", message: (n: number) => string) {
    startTransition(async () => {
      const result = await reviewOrganizers(ids, change);
      setNotice(result.ok ? message(result.changed ?? ids.length) : result.message);
      if (result.ok) setSelected(new Set());
      router.refresh();
    });
  }
  function apply(a: Action) {
    run([a.id], a.to === "Verified" ? "verify" : a.to === "Suspended" ? "suspend" : "reinstate", () => a.message);
  }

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
  const verifiable = selectedRows.filter((o) => o.status === "Pending" || o.status === "Unverified");

  function verifySelected() {
    run(verifiable.map((o) => o.id), "verify", (n) => `${n} ${n === 1 ? "account" : "accounts"} verified.`);
  }

  function exportCsv() {
    const list = selectedRows.length ? selectedRows : filtered;
    downloadCsv(
      "convena-organizers.csv",
      ["Organizer ID", "Name", "Email", "Account type", "Events", "Tickets sold", "Revenue (NGN)", "Status", "Joined"],
      list.map((o) => [o.id, o.name, o.email, o.type, o.events, o.ticketsSold, o.revenue, o.status, o.joined]),
    );
  }

  const statCards = [
    { label: "Total Organizers", value: counts.all, Icon: Users, tint: "bg-[#F1EAFE] text-[#6A12B8]", blob: "text-[#F1EAFE]" },
    { label: "Verified", value: counts.Verified, Icon: CheckCircle2, tint: "bg-[#E4F7EE] text-[#12A150]", blob: "text-[#E4F7EE]" },
    { label: "Pending Verification", value: counts.Pending, Icon: Clock, tint: "bg-[#FFF1D6] text-[#C77700]", blob: "text-[#FFF1D6]" },
    { label: "Suspended", value: counts.Suspended, Icon: Ban, tint: "bg-[#FFE3E1] text-[#E11D48]", blob: "text-[#FFE3E1]" },
  ];

  const card = "rounded-2xl border border-[#EDE5FA] bg-white shadow-[0_8px_24px_-16px_rgba(62,10,120,0.25)]";
  const checkbox = "size-5 cursor-pointer rounded accent-[#6A12B8]";

  return (
    <div className="mx-auto max-w-[96rem] space-y-5">
      <div className="flex justify-end">
        <Link
          href="/admin/organizers/new"
          className="inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] px-6 text-base font-semibold text-white shadow-[0_14px_28px_-14px_rgba(106,18,184,0.8)] outline-none hover:opacity-95 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2"
        >
          <Plus className="size-5" aria-hidden /> Add Organizer
        </Link>
      </div>

      <section aria-label="Organizer summary" className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map(({ label, value, Icon, tint, blob }) => {
          return (
            <article key={label} className={cn(card, "relative overflow-hidden p-5")}>
              <svg aria-hidden viewBox="0 0 120 90" className={cn("pointer-events-none absolute -right-2 -bottom-2 w-28", blob)}>
                <path d="M120 0C70 6 40 30 28 90H120Z" fill="currentColor" />
              </svg>
              <div className="relative flex items-center gap-3 2xl:gap-4">
                <span aria-hidden className={cn("grid size-12 shrink-0 place-items-center rounded-2xl 2xl:size-14", tint)}>
                  <Icon className="size-6 2xl:size-7" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-[#14122B]">{label}</h2>
                  <p className="text-2xl font-extrabold tracking-tight text-[#14122B] 2xl:text-3xl">{value.toLocaleString("en-US")}</p>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <nav aria-label="Filter organizers by status" className={cn(card, "overflow-x-auto p-2")}>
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
                  <span className={cn("rounded-lg px-2 py-0.5 text-sm font-bold", active ? "bg-white/20 text-white" : "bg-[#F1EAFE] text-[#4A4862]")}>
                    {counts[value].toLocaleString("en-US")}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <section aria-label="Organizers" className={cn(card, "p-4 sm:p-5")}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))_auto]">
          <div className={cn(selectWrap, "sm:col-span-2 lg:col-span-1")}>
            <Search className="size-4 shrink-0 text-[#5B5B70]" aria-hidden />
            <label htmlFor="admin-org-q" className="sr-only">
              Search organizers
            </label>
            <input
              id="admin-org-q"
              type="search"
              value={query}
              onChange={(e) => setQueryF(e.target.value)}
              placeholder="Search organizers…"
              className="w-0 min-w-0 flex-1 bg-transparent outline-none placeholder:text-[#8A86A0]"
            />
          </div>
          <PlainSelect id="admin-org-type" label="Account type" value={type} onChange={setTypeF} all="All Account Types" options={ACCOUNT_TYPES} />
          <PlainSelect id="admin-org-status" label="Status" value={status} onChange={(v) => setStatusF(v as "all" | OrganizerStatus)} all="All Statuses" options={ORGANIZER_STATUSES} />
          <SelectFilter idPrefix="admin-org" label="Joined" Icon={CalendarDays} value={time} onChange={setTimeF} options={TIME_OPTIONS} />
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
            {verifiable.length > 0 && (
              <button type="button" onClick={verifySelected} className="rounded-lg bg-[#6A12B8] px-3 py-1.5 font-bold text-white outline-none hover:bg-[#5A0FA0] focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-1">
                Verify {verifiable.length}
              </button>
            )}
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
            <p className="text-lg font-bold text-[#14122B]">No organizers match your filters</p>
            <p className="mt-1 text-sm text-[#5B5B70]">Try a different search or clear a filter.</p>
          </div>
        ) : (
          <>
            {view === "list" && (
              <div className="mt-4 hidden overflow-x-auto md:block">
                <table className="w-full min-w-[56rem] text-left text-sm">
                  <caption className="sr-only">Organizers on Convena</caption>
                  <thead>
                    <tr className="bg-[#F6F1FD] text-[#14122B]">
                      <th scope="col" className="w-12 rounded-l-lg px-3 py-3">
                        <input
                          type="checkbox"
                          aria-label="Select all organizers on this page"
                          checked={allOnPage}
                          ref={(el) => {
                            if (el) el.indeterminate = someOnPage && !allOnPage;
                          }}
                          onChange={togglePage}
                          className={checkbox}
                        />
                      </th>
                      {["Organizer", "Account Type", "Events", "Tickets Sold", "Revenue", "Status", "Joined"].map((h) => (
                        <th key={h} scope="col" className="px-2.5 py-3 font-bold">
                          {h}
                        </th>
                      ))}
                      <th scope="col" className="rounded-r-lg px-2.5 py-3 text-right font-bold">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDE5FA]">
                    {rows.map((o) => (
                      <tr key={o.id} className={cn(selected.has(o.id) && "bg-[#FBF8FF]")}>
                        <td className="px-3 py-3">
                          <input type="checkbox" aria-label={`Select ${o.name}`} checked={selected.has(o.id)} onChange={() => toggleOne(o.id)} className={checkbox} />
                        </td>
                        <td className="px-2.5 py-3">
                          <div className="flex min-w-[12rem] items-center gap-3">
                            <Mark o={o} />
                            <div className="min-w-0">
                              <Link href={`/admin/organizers/${o.id}`} className="font-bold text-[#14122B] outline-none hover:text-[#6A12B8] focus-visible:underline">
                                {o.name}
                              </Link>
                              <p className="truncate text-xs text-[#5B5B70]">{o.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-2.5 py-3">
                          <TypeChip type={o.type} />
                        </td>
                        <td className="px-2.5 py-3 font-bold text-[#14122B]">{o.events.toLocaleString("en-US")}</td>
                        <td className="px-2.5 py-3 font-semibold whitespace-nowrap text-[#14122B]">{o.ticketsSold.toLocaleString("en-US")}</td>
                        <td className="px-2.5 py-3 font-bold whitespace-nowrap text-[#14122B]">{formatNaira(o.revenue)}</td>
                        <td className="px-2.5 py-3">
                          <StatusBadge status={o.status} />
                        </td>
                        <td className="px-2.5 py-3 whitespace-nowrap text-[#14122B]">{fmtDate(o.joined)}</td>
                        <td className="px-2.5 py-3 text-right">
                          <RowMenu o={o} onApply={apply} onSuspend={setToSuspend} />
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
                    <input type="checkbox" aria-label={`Select ${o.name}`} checked={selected.has(o.id)} onChange={() => toggleOne(o.id)} className={cn(checkbox, "mt-3")} />
                    <Mark o={o} />
                    <div className="min-w-0 flex-1">
                      <Link href={`/admin/organizers/${o.id}`} className="font-bold text-[#14122B] outline-none hover:text-[#6A12B8] focus-visible:underline">
                        {o.name}
                      </Link>
                      <p className="truncate text-xs text-[#5B5B70]">{o.email}</p>
                    </div>
                    <RowMenu o={o} onApply={apply} onSuspend={setToSuspend} />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <TypeChip type={o.type} />
                    <StatusBadge status={o.status} />
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                    <div>
                      <dt className="text-xs text-[#5B5B70]">Events</dt>
                      <dd className="font-semibold">{o.events.toLocaleString("en-US")}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#5B5B70]">Tickets sold</dt>
                      <dd className="font-semibold">{o.ticketsSold.toLocaleString("en-US")}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#5B5B70]">Revenue</dt>
                      <dd className="font-bold">{formatNaira(o.revenue)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#5B5B70]">Joined</dt>
                      <dd className="font-medium">{fmtDate(o.joined)}</dd>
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
              ? "Showing 0 organizers"
              : `Showing ${(start + 1).toLocaleString("en-US")} – ${(start + rows.length).toLocaleString("en-US")} of ${filtered.length.toLocaleString("en-US")} organizers`}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <div className={cn(selectWrap, "h-10 w-36")}>
              <label className="sr-only" htmlFor="admin-org-per">
                Organizers per page
              </label>
              <select
                id="admin-org-per"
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
        open={toSuspend !== null}
        title={`Suspend ${toSuspend?.name ?? "this organizer"}?`}
        confirmLabel="Suspend organizer"
        onCancel={() => setToSuspend(null)}
        onConfirm={() => {
          if (toSuspend) apply({ id: toSuspend.id, name: toSuspend.name, to: "Suspended", message: `${toSuspend.name} suspended.` });
          setToSuspend(null);
        }}
      >
        They won&rsquo;t be able to create or publish events while suspended. You can reinstate the account later.
      </ConfirmDialog>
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
  options: readonly string[];
}) {
  return (
    <div className={selectWrap}>
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="w-full min-w-0 cursor-pointer appearance-none bg-transparent pr-6 outline-none">
        <option value="all">{all}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <Chevron />
    </div>
  );
}
