"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, Calendar, ChevronRight, Clock, Download, Eye, Layers, Link2, Loader2, MapPin, MoreHorizontal, Pause, Pencil, Play, Plus, QrCode, ScanLine, Settings2, Ticket, TicketCheck, Users, Wallet, X, ArrowLeft } from "lucide-react";

import { setEventPurchaseLimit, setEventSales, setEventSalesPeriod, setTicketTypeSales, type Result } from "@/app/actions/event-tickets";
import { ShareDialog } from "@/components/share-event";
import { formatNaira } from "@/lib/dashboard-data";
import type { EventTicketDetails } from "@/lib/event-tickets";
import { TT_MAX_PER_ORDER } from "@/lib/validation/ticket-type";
import { cn } from "@/lib/utils";

import { EventSalesChart } from "./event-sales-chart";
import { menuItemClass, PopoverMenu } from "./popover-menu";
import { Switch } from "./switch";

const STATUS_STYLE: Record<string, string> = {
  "On Sale": "bg-[#D3F2E2] text-[#0B7A3B]",
  "Sold Out": "bg-[#FFE3E1] text-[#B42318]",
  Paused: "bg-[#FFF1D6] text-[#9A5B00]",
  Draft: "bg-[#ECEBF2] text-[#4A4862]",
};
const EVENT_STATUS_STYLE: Record<string, string> = {
  Published: "bg-[#D3F2E2] text-[#0B7A3B]",
  Ongoing: "bg-[#D3F2E2] text-[#0B7A3B]",
  "In review": "bg-[#FFF1D6] text-[#9A5B00]",
  Draft: "bg-[#ECEBF2] text-[#4A4862]",
  Completed: "bg-[#ECEBF2] text-[#4A4862]",
  Cancelled: "bg-[#FFE3E1] text-[#B42318]",
};

const iconBtn = "grid size-9 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]";
const field = "h-11 w-full rounded-xl border border-[#E4DAF6] bg-white px-3 text-[#14122B] outline-none focus:border-[#6D28F2] focus:ring-2 focus:ring-[#6D28F2]/25";

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-label={title} className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl p-0 backdrop:bg-[#14122B]/50">
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-xl font-extrabold text-[#14122B]">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className={iconBtn}>
            <X className="size-5" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

function SaveRow({ pending, error, onClose }: { pending: boolean; error: string; onClose: () => void }) {
  return (
    <>
      {error && <p role="alert" className="mt-4 rounded-xl bg-[#FFE3E1] px-3.5 py-2.5 text-sm font-semibold text-[#B42318]">{error}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="h-11 rounded-xl border border-[#E4DAF6] px-5 text-sm font-bold text-[#14122B] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">Cancel</button>
        <button type="submit" disabled={pending} className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] px-5 text-sm font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:opacity-60">
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Save
        </button>
      </div>
    </>
  );
}

export function EventTicketsView({ data }: { data: EventTicketDetails }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [sharing, setSharing] = useState(false);
  const [dialog, setDialog] = useState<null | "period" | "limit">(null);
  const [salesOn, setSalesOn] = useState(data.settings.salesOn);
  const [busyType, setBusyType] = useState<string | null>(null);
  const { settings: s, totals } = data;

  // Show what the server now holds after a refresh.
  useEffect(() => setSalesOn(data.settings.salesOn), [data.settings.salesOn]);

  function run(job: () => Promise<Result>, after?: () => void, undo?: () => void) {
    setError("");
    start(async () => {
      const r = await job();
      if (!r.ok) {
        setError(r.error);
        undo?.();
        return;
      }
      after?.();
      router.refresh();
    });
  }

  const base = `/dashboard/tickets/event/${data.slug}`;
  const stats = [
    { label: "Total Tickets", value: totals.tickets === null ? "Unlimited" : totals.tickets.toLocaleString("en-US"), Icon: Ticket },
    { label: "Tickets Sold", value: totals.sold.toLocaleString("en-US"), Icon: Users },
    { label: "Revenue", value: formatNaira(totals.revenue), Icon: BarChart3 },
    { label: "Sell-through Rate", value: totals.sellThrough === null ? "\u2014" : `${totals.sellThrough}%`, Icon: TicketCheck },
  ];

  return (
    <div className="mx-auto max-w-[96rem] space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <Link href={`/dashboard/tickets?event=${data.slug}`} aria-label="Back to tickets" className="mt-6 grid size-10 shrink-0 place-items-center rounded-full text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
            <ArrowLeft className="size-6" aria-hidden />
          </Link>
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-[#5B5B70]">
              <Link href={`/dashboard/tickets?event=${data.slug}`} className="hover:text-[#14122B] hover:underline">Tickets</Link>
              <ChevronRight className="size-3.5" aria-hidden />
              <span className="max-w-[16rem] truncate">{data.title}</span>
              <ChevronRight className="size-3.5" aria-hidden />
              <span aria-current="page" className="font-bold text-[#14122B]">Details</span>
            </nav>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#14122B]">Ticket Details</h1>
            <p className="text-[#3A3852]">Manage ticket types, pricing and sales for {data.title}.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {data.isPublic && (
            <Link href={`/events/${data.slug}`} className="inline-flex h-12 items-center gap-2 rounded-xl border border-[#E4DAF6] bg-white px-5 font-bold text-[#14122B] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
              <Eye className="size-5" aria-hidden /> View Event
            </Link>
          )}
          <Link href={`/dashboard/tickets/new?event=${data.slug}`} className="inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] px-5 font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2">
            <Plus className="size-5" aria-hidden /> Add Ticket Type
          </Link>
        </div>
      </div>

      {error && <p role="alert" className="rounded-xl bg-[#FFE3E1] px-4 py-3 text-sm font-semibold text-[#B42318]">{error}</p>}

      <section aria-label="Event" className="flex flex-wrap items-center gap-5 rounded-2xl border border-[#E4DAF6] bg-white p-4 sm:p-5">
        <div className="relative h-24 w-full shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-[#3B0F7A] to-[#7B1FD0] sm:w-56">
          {data.banner ? <Image src={data.banner} alt="" fill unoptimized sizes="224px" className="object-cover" /> : <Ticket aria-hidden className="absolute top-1/2 left-1/2 size-10 -translate-x-1/2 -translate-y-1/2 text-white/30" strokeWidth={1.25} />}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl font-extrabold text-[#14122B]">{data.title}</h2>
          <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1.5 text-sm text-[#3A3852]">
            <li className="flex items-center gap-2"><Calendar className="size-4 text-[#6A12B8]" aria-hidden />{data.dateLabel}</li>
            <li className="flex items-center gap-2"><Clock className="size-4 text-[#6A12B8]" aria-hidden />{data.timeLabel}</li>
            <li className="flex w-full items-center gap-2"><MapPin className="size-4 shrink-0 text-[#6A12B8]" aria-hidden />{data.place}</li>
          </ul>
        </div>
        <div className="flex items-center gap-3">
          <span className={cn("inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-bold", EVENT_STATUS_STYLE[data.statusLabel] ?? "bg-[#ECEBF2] text-[#4A4862]")}>
            <span aria-hidden className="size-2 rounded-full bg-current" /> {data.statusLabel}
          </span>
          <PopoverMenu label="More actions for this event" triggerClassName="grid size-11 place-items-center rounded-xl border border-[#E4DAF6] text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]" trigger={<MoreHorizontal className="size-5" aria-hidden />}>
            {data.status !== "draft" && data.status !== "cancelled" && (
              <button type="button" onClick={() => setSharing(true)} className={menuItemClass}><Link2 className="size-4" aria-hidden /> Share event</button>
            )}
            <Link href={`/dashboard/orders?event=${data.slug}`} className={menuItemClass}><Wallet className="size-4" aria-hidden /> View orders</Link>
            <Link href={`/dashboard/attendees?event=${data.slug}`} className={menuItemClass}><Users className="size-4" aria-hidden /> View attendees</Link>
          </PopoverMenu>
        </div>
      </section>

      <section aria-label="Ticket summary" className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, Icon }) => (
          <article key={label} className="flex items-center gap-4 rounded-2xl border border-[#E4DAF6] bg-white p-4 sm:p-5">
            <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full bg-[#F1EAFE] text-[#6A12B8]"><Icon className="size-7" strokeWidth={1.6} /></span>
            <div className="min-w-0">
              <h3 className="text-sm text-[#3A3852]">{label}</h3>
              <p className="truncate text-3xl font-extrabold tracking-tight text-[#14122B]">{value}</p>
            </div>
          </article>
        ))}
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="min-w-0 space-y-6">
          <section aria-labelledby="tt-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-5 sm:p-6">
            <h2 id="tt-title" className="text-xl font-extrabold text-[#14122B]">Ticket Types</h2>
            <div className="relative -mx-5 mt-4 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
              <table className="w-full min-w-[42rem] text-left text-sm">
                <caption className="sr-only">Ticket types for {data.title}</caption>
                <thead>
                  <tr className="bg-[#F6F1FD] text-xs font-bold text-[#14122B]">
                    <th scope="col" className="rounded-l-xl px-4 py-3">Ticket Type</th>
                    <th scope="col" className="px-2 py-3">Price</th>
                    <th scope="col" className="px-2 py-3">Sold / Total</th>
                    <th scope="col" className="px-2 py-3">Revenue</th>
                    <th scope="col" className="px-2 py-3">Status</th>
                    <th scope="col" className="rounded-r-xl px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8FA]">
                  {data.types.length === 0 && (
                    <tr><td colSpan={6} className="px-4 py-10 text-center text-[#5B5B70]">No ticket types yet. Use <span className="font-semibold text-[#14122B]">Add Ticket Type</span> to create one.</td></tr>
                  )}
                  {data.types.map((t) => (
                    <tr key={t.id}>
                      <th scope="row" className="px-4 py-4 font-normal">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="font-bold text-[#14122B]">{t.name}</span>
                          {t.category && <span className="rounded-md bg-[#F1EAFE] px-2.5 py-1 text-xs font-medium text-[#5B1FD1]">{t.category}</span>}
                        </div>
                        {t.description && <p className="mt-0.5 max-w-[16rem] truncate text-xs text-[#5B5B70]">{t.description}</p>}
                      </th>
                      <td className="whitespace-nowrap px-2 py-4 font-bold text-[#14122B]">{t.price === 0 ? "Free" : formatNaira(t.price)}</td>
                      <td className="whitespace-nowrap px-2 py-4 text-[#14122B]">{t.sold.toLocaleString("en-US")} / {t.quantity === null ? "\u221E" : t.quantity.toLocaleString("en-US")}</td>
                      <td className="whitespace-nowrap px-2 py-4 font-bold text-[#14122B]">{t.sold ? formatNaira(t.revenue) : "\u2014"}</td>
                      <td className="px-2 py-4"><span className={cn("inline-block whitespace-nowrap rounded-md px-3 py-1 text-xs font-bold", STATUS_STYLE[t.status])}>{t.status}</span></td>
                      <td className="px-4 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <Link href={`/dashboard/tickets/${t.id}/edit`} aria-label={`Edit ${t.name} ticket`} className={iconBtn}>
                            <Pencil className="size-[18px]" aria-hidden />
                          </Link>
                          <PopoverMenu label={`More actions for ${t.name}`} triggerClassName={iconBtn} trigger={busyType === t.id ? <Loader2 className="size-[18px] animate-spin" aria-hidden /> : <MoreHorizontal className="size-[18px]" aria-hidden />}>
                            {(t.status === "On Sale" || t.status === "Sold Out" || t.status === "Paused") && (
                              <button
                                type="button"
                                onClick={() => {
                                  setBusyType(t.id);
                                  run(() => setTicketTypeSales({ slug: data.slug, typeId: t.id, on: t.status === "Paused" }), () => setBusyType(null), () => setBusyType(null));
                                }}
                                className={menuItemClass}
                              >
                                {t.status === "Paused" ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />} {t.status === "Paused" ? "Resume sales" : "Pause sales"}
                              </button>
                            )}
                            <Link href={`/dashboard/tickets/${t.id}/edit`} className={menuItemClass}><Pencil className="size-4" aria-hidden /> Edit ticket</Link>
                            <Link href={`/dashboard/orders?ticket=${t.id}`} className={menuItemClass}><Wallet className="size-4" aria-hidden /> View orders</Link>
                            <Link href={`/dashboard/attendees?ticket=${t.id}`} className={menuItemClass}><Users className="size-4" aria-hidden /> View attendees</Link>
                          </PopoverMenu>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="so-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="so-title" className="text-xl font-extrabold text-[#14122B]">Sales Overview</h2>
              <p className="flex items-center gap-5 text-sm text-[#3A3852]">
                <span className="flex items-center gap-2"><span aria-hidden className="size-2.5 rounded-full bg-[#6A12B8]" /> Tickets Sold</span>
                <span className="flex items-center gap-2"><span aria-hidden className="size-2.5 rounded-full bg-[#C084FC]" /> Revenue (&#8358;)</span>
              </p>
            </div>
            <p className="mt-1 text-sm text-[#5B5B70]">{totals.sold === 0 ? "No sales yet. Daily sales will appear here." : "The last 30 days. Bars are tickets sold each day; the line is total revenue so far."}</p>
            <div className="mt-3"><EventSalesChart data={data.chart} /></div>
          </section>
        </div>

        <div className="min-w-0 space-y-6">
          <section aria-labelledby="ts-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-5 sm:p-6">
            <h2 id="ts-title" className="flex items-center gap-3 text-xl font-extrabold text-[#14122B]"><Settings2 className="size-6 text-[#6A12B8]" aria-hidden /> Ticket Settings</h2>
            <ul className="mt-4 divide-y divide-[#EFE8FA]">
              <li className="flex items-center gap-3 py-3.5">
                <Ticket className="size-6 shrink-0 text-[#14122B]" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p id="sales-label" className="font-bold text-[#14122B]">Ticket Sales</p>
                  <p id="sales-help" className="text-xs text-[#5B5B70]">{s.canToggle ? "Allow ticket purchases for this event" : "Publish a ticket type to start selling"}</p>
                </div>
                <Switch
                  checked={salesOn}
                  disabled={!s.canToggle || pending}
                  labelledBy="sales-label"
                  describedBy="sales-help"
                  onChange={(on) => {
                    setSalesOn(on);
                    run(() => setEventSales({ slug: data.slug, on }), undefined, () => setSalesOn(!on));
                  }}
                />
              </li>
              <li className="flex items-center gap-3 py-3.5">
                <Calendar className="size-6 shrink-0 text-[#14122B]" aria-hidden />
                <div className="min-w-0 flex-1"><p className="font-bold text-[#14122B]">Sales Period</p><p className="text-xs text-[#5B5B70]">{s.periodLabel}</p></div>
                <button type="button" onClick={() => setDialog("period")} className="h-9 rounded-lg border border-[#E4DAF6] px-4 text-sm font-bold text-[#14122B] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">Edit</button>
              </li>
              <li className="flex items-center gap-3 py-3.5">
                <Layers className="size-6 shrink-0 text-[#14122B]" aria-hidden />
                <div className="min-w-0 flex-1"><p className="font-bold text-[#14122B]">Purchase Limit</p><p className="text-xs text-[#5B5B70]">{s.maxPerOrderLabel}</p></div>
                <button type="button" onClick={() => setDialog("limit")} className="h-9 rounded-lg border border-[#E4DAF6] px-4 text-sm font-bold text-[#14122B] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">Edit</button>
              </li>
              <li className="flex items-center gap-3 py-3.5">
                <QrCode className="size-6 shrink-0 text-[#14122B]" aria-hidden />
                <div className="min-w-0 flex-1"><p className="font-bold text-[#14122B]">Check-in Mode</p><p className="text-xs text-[#5B5B70]">QR Code / Manual (Recommended)</p></div>
                <Link href={`/dashboard/tickets?event=${data.slug}&section=check-ins`} className="inline-flex h-9 items-center rounded-lg border border-[#E4DAF6] px-4 text-sm font-bold text-[#14122B] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">Open</Link>
              </li>
            </ul>
          </section>

          <section aria-labelledby="qa-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-5 sm:p-6">
            <h2 id="qa-title" className="flex items-center gap-3 text-xl font-extrabold text-[#14122B]"><ScanLine className="size-6 text-[#6A12B8]" aria-hidden /> Quick Actions</h2>
            <ul className="mt-4 space-y-3">
              {[
                { label: "View Check-in List", Icon: QrCode, href: `/dashboard/tickets?event=${data.slug}&section=check-ins` },
                { label: "Export Attendees (CSV)", Icon: Download, href: `${base}/attendees.csv`, download: true },
              ].map(({ label, Icon, href, download }) => (
                <li key={label}>
                  {download ? (
                    <a href={href} download className="flex h-14 items-center gap-3 rounded-xl border border-[#E4DAF6] px-4 font-bold text-[#14122B] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
                      <Icon className="size-6" aria-hidden /> <span className="flex-1">{label}</span> <ChevronRight className="size-5" aria-hidden />
                    </a>
                  ) : (
                    <Link href={href} className="flex h-14 items-center gap-3 rounded-xl border border-[#E4DAF6] px-4 font-bold text-[#14122B] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
                      <Icon className="size-6" aria-hidden /> <span className="flex-1">{label}</span> <ChevronRight className="size-5" aria-hidden />
                    </Link>
                  )}
                </li>
              ))}
              <li>
                <button type="button" onClick={() => setSharing(true)} className="flex h-14 w-full items-center gap-3 rounded-xl border border-[#E4DAF6] px-4 text-left font-bold text-[#14122B] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
                  <Link2 className="size-6" aria-hidden /> <span className="flex-1">Share Ticket Purchase Link</span> <ChevronRight className="size-5" aria-hidden />
                </button>
              </li>
            </ul>
          </section>
        </div>
      </div>

      {sharing && <ShareDialog slug={data.slug} title={data.title} live={data.isPublic} onClose={() => setSharing(false)} />}
      {dialog === "period" && <PeriodDialog data={data} onClose={() => setDialog(null)} onSaved={() => router.refresh()} />}
      {dialog === "limit" && <LimitDialog data={data} onClose={() => setDialog(null)} onSaved={() => router.refresh()} />}
    </div>
  );
}

function PeriodDialog({ data, onClose, onSaved }: { data: EventTicketDetails; onClose: () => void; onSaved: () => void }) {
  const p = data.settings.period;
  const [v, setV] = useState(p);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <Dialog title="Sales period" onClose={onClose}>
      <p className="mt-1 text-sm text-[#5B5B70]">Applies to every ticket type of this event. Times are in the event&rsquo;s time zone ({data.timezone.replace("_", " ")}).</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setError("");
          start(async () => {
            const r = await setEventSalesPeriod({ slug: data.slug, startDate: v.startDate, startTime: v.startTime || "00:00", endDate: v.endDate, endTime: v.endTime || "00:00" });
            if (!r.ok) return setError(r.error);
            onSaved();
            onClose();
          });
        }}
      >
        <fieldset className="mt-4">
          <legend className="text-sm font-bold text-[#14122B]">Sales open <span className="font-normal text-[#5B5B70]">(leave empty to open straight away)</span></legend>
          <div className="mt-1.5 grid grid-cols-[minmax(0,1fr)_7.5rem] gap-2">
            <input type="date" aria-label="Sales open date" value={v.startDate} onChange={(e) => setV({ ...v, startDate: e.target.value })} className={field} />
            <input type="time" aria-label="Sales open time" value={v.startTime} onChange={(e) => setV({ ...v, startTime: e.target.value })} className={field} />
          </div>
        </fieldset>
        <fieldset className="mt-4">
          <legend className="text-sm font-bold text-[#14122B]">Sales close</legend>
          <div className="mt-1.5 grid grid-cols-[minmax(0,1fr)_7.5rem] gap-2">
            <input type="date" required aria-label="Sales close date" value={v.endDate} onChange={(e) => setV({ ...v, endDate: e.target.value })} className={field} />
            <input type="time" required aria-label="Sales close time" value={v.endTime} onChange={(e) => setV({ ...v, endTime: e.target.value })} className={field} />
          </div>
        </fieldset>
        <SaveRow pending={pending} error={error} onClose={onClose} />
      </form>
    </Dialog>
  );
}

function LimitDialog({ data, onClose, onSaved }: { data: EventTicketDetails; onClose: () => void; onSaved: () => void }) {
  const [max, setMax] = useState(String(data.settings.maxPerOrder));
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <Dialog title="Purchase limit" onClose={onClose}>
      <p className="mt-1 text-sm text-[#5B5B70]">The most tickets one buyer can take in a single order. Applies to every ticket type of this event.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setError("");
          start(async () => {
            const r = await setEventPurchaseLimit({ slug: data.slug, max: Number(max) });
            if (!r.ok) return setError(r.error);
            onSaved();
            onClose();
          });
        }}
      >
        <label htmlFor="limit-max" className="mt-4 block text-sm font-bold text-[#14122B]">Maximum tickets per order</label>
        <input id="limit-max" type="number" inputMode="numeric" min={1} max={TT_MAX_PER_ORDER} required value={max} onChange={(e) => setMax(e.target.value)} className={cn(field, "mt-1.5")} />
        <p className="mt-1 text-xs text-[#5B5B70]">Between 1 and {TT_MAX_PER_ORDER}.</p>
        <SaveRow pending={pending} error={error} onClose={onClose} />
      </form>
    </Dialog>
  );
}
