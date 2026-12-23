import { CalendarDays, Crown, BarChart3, Ticket } from "lucide-react";

import { formatNaira } from "@/lib/dashboard-data";
import { slotLabel, type EventValues } from "@/lib/validation/event";
import { toInt, ticketTotals, type TicketDraft } from "@/lib/validation/tickets";
import { cn } from "@/lib/utils";

import { formatDay } from "./event-preview";

export function TicketsPreviewPanel({ values, bannerUrl, tickets, paid }: { values: EventValues; bannerUrl: string | null; tickets: TicketDraft[]; paid: boolean }) {
  const on = tickets.filter((t) => t.active);
  const totals = ticketTotals(tickets, paid);
  const when = values.startDate ? `${formatDay(values.startDate)} \u2022 ${slotLabel(values.startTime)}${values.endDate === values.startDate ? ` \u2013 ${slotLabel(values.endTime)}` : ""}` : "Date to be set";

  return (
    <>
      <section aria-labelledby="tp-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
            <Ticket className="size-6" aria-hidden />
          </span>
          <div>
            <h2 id="tp-title" className="text-lg font-extrabold leading-tight text-[#14122B]">
              Ticket Preview
            </h2>
            <p className="text-sm text-[#5B5B70]">This is how your tickets will appear on your event page.</p>
          </div>
        </div>

        <div className="relative mt-4 aspect-[2/1] overflow-hidden rounded-2xl bg-gradient-to-br from-[#3E0A78] to-[#6D28F2]">
          {bannerUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- a blob: preview URL, so next/image can't optimise it
            <img src={bannerUrl} alt="" className="absolute inset-0 size-full object-cover" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-4">
            <p className="break-words text-2xl font-extrabold leading-tight text-white">{values.title.trim() || "Your event title"}</p>
            <p className="mt-1 flex items-center gap-2 text-sm text-white/90">
              <CalendarDays className="size-4 shrink-0" aria-hidden /> {when}
            </p>
          </div>
        </div>

        {on.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-[#D9C9F7] px-4 py-6 text-center text-sm text-[#5B5B70]">Tickets you put on sale will show here.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {on.map((t) => {
              const vip = /vip/i.test(t.name);
              const price = toInt(t.price);
              return (
                <li key={t.id} className="flex items-start gap-3 rounded-2xl border border-[#E4DAF6] p-3">
                  <span className={cn("grid size-12 shrink-0 place-items-center rounded-xl", vip ? "bg-[#FFF1D6] text-[#D97706]" : "bg-[#F1EAFE] text-[#6A12B8]")}>
                    {vip ? <Crown className="size-6" aria-hidden /> : <Ticket className="size-6" aria-hidden />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-bold text-[#14122B]">{t.name.trim() || "Untitled ticket"}</p>
                    {t.description.trim() && <p className="break-words text-sm text-[#4A4862]">{t.description}</p>}
                  </div>
                  <p className="shrink-0 font-extrabold text-[#14122B]">{paid ? (Number.isNaN(price) ? "₦0" : formatNaira(price)) : "Free"}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="ts-title" className="rounded-2xl bg-[#F1EAFE] p-4 sm:p-5">
        <h2 id="ts-title" className="flex items-center gap-2 text-lg font-extrabold text-[#5B1FD1]">
          <BarChart3 className="size-5" aria-hidden /> Ticket Summary
        </h2>
        <dl className="mt-3 divide-y divide-[#DCCBF7] text-[15px]">
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-[#14122B]">Total Ticket Types</dt>
            <dd className="font-bold text-[#14122B]">{totals.types}</dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-[#14122B]">Total Quantity</dt>
            <dd className="font-bold text-[#14122B]">{totals.quantity.toLocaleString("en-US")}</dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-[#14122B]">Estimated Revenue</dt>
            <dd className="text-lg font-extrabold text-[#5B1FD1]">{formatNaira(totals.revenue)}</dd>
          </div>
        </dl>
        <p className="mt-1 text-xs text-[#5B5B70]">If every ticket sells, before Convena&rsquo;s 5% fee.</p>
      </section>
    </>
  );
}
