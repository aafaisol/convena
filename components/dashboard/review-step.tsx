"use client";

import type { ReactNode } from "react";
import { ArrowLeft, Award, BarChart3, CalendarDays, Crown, Eye, FileText, Layers, Link2, Loader2, MapPin, Pencil, QrCode, Rocket, SlidersHorizontal, Ticket, UserRound, Users, ListChecks, type LucideIcon } from "lucide-react";

import { formatNaira } from "@/lib/dashboard-data";
import { EVENT_CATEGORIES, EVENT_FORMATS, slotLabel, type EventValues } from "@/lib/validation/event";
import { collectedFields, POLICIES, VISIBILITY, type AdditionalSettings } from "@/lib/validation/event-settings";
import { toInt, type TicketDraft, type TicketSettings } from "@/lib/validation/tickets";
import { cn } from "@/lib/utils";

import { formatDay } from "./event-preview";

const NOT_SET = <span className="text-[#8A86A0]">Not set</span>;

function Card({ id, Icon, title, description, onEdit, children }: { id: string; Icon: LucideIcon; title: string; description: string; onEdit: () => void; children: ReactNode }) {
  return (
    <section aria-labelledby={`rv-${id}-title`} className="rounded-2xl border border-[#E4DAF6] p-4">
      <div className="flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
          <Icon className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id={`rv-${id}-title`} className="text-lg font-extrabold leading-tight text-[#14122B]">
            {title}
          </h3>
          <p className="text-sm text-[#5B5B70]">{description}</p>
        </div>
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${title}`}
          className="flex h-10 shrink-0 items-center gap-2 rounded-xl border border-[#E4DAF6] bg-white px-4 text-sm font-bold text-[#5B1FD1] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
        >
          <Pencil className="size-4" aria-hidden /> Edit
        </button>
      </div>
      <div className="mt-4 border-t border-[#EFE8FA] pt-4">{children}</div>
    </section>
  );
}

function Item({ label, children, Icon }: { label: string; children: ReactNode; Icon?: LucideIcon }) {
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      {Icon && <Icon className="mt-0.5 size-5 shrink-0 text-[#6A12B8]" aria-hidden />}
      <div className="min-w-0">
        <dt className="text-sm font-bold text-[#14122B]">{label}</dt>
        <dd className="break-words text-[15px] text-[#14122B]">{children}</dd>
      </div>
    </div>
  );
}

export function ReviewStep({
  values,
  tickets,
  ticketSettings,
  settings,
  pending,
  onEdit,
  onBack,
  onPublish,
}: {
  values: EventValues;
  tickets: TicketDraft[];
  ticketSettings: TicketSettings;
  settings: AdditionalSettings;
  pending: boolean;
  onEdit: (step: number) => void;
  onBack: () => void;
  onPublish: () => void;
}) {
  const category = EVENT_CATEGORIES.find((c) => c.value === values.category)?.label;
  const format = EVENT_FORMATS.find((f) => f.value === values.format)?.label;
  const when = values.startDate ? `${formatDay(values.startDate)} \u2022 ${slotLabel(values.startTime)}${values.endDate === values.startDate ? ` \u2013 ${slotLabel(values.endTime)}` : values.endDate ? ` \u2013 ${formatDay(values.endDate)}, ${slotLabel(values.endTime)}` : ""}` : null;
  const on = tickets.filter((t) => t.active);
  const off = tickets.length - on.length;
  const salesEnd = ticketSettings.salesEndDate ? `${formatDay(ticketSettings.salesEndDate)} \u2022 ${slotLabel(ticketSettings.salesEndTime)}` : null;
  const limit = ticketSettings.limitOn ? toInt(ticketSettings.limit) : Number.NaN;
  const visibility = VISIBILITY.find((v) => v.value === settings.visibility)!.label;
  const policies = POLICIES.filter((p) => settings.policies[p.key].trim()).length;

  return (
    <div className="mt-5 space-y-5">
      <div>
        <h2 className="text-2xl font-extrabold text-[#14122B]">Review &amp; Publish</h2>
        <p className="text-[#5B5B70]">Take a final look at your event details before publishing.</p>
      </div>

      <Card id="details" Icon={CalendarDays} title="Event Details" description="Basic information about your event." onEdit={() => onEdit(1)}>
        <dl className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-3">
          <Item label="Event Title">{values.title.trim() || NOT_SET}</Item>
          <Item label="Category">{category ?? NOT_SET}</Item>
          <Item label="Format">{format ?? NOT_SET}</Item>
        </dl>
        <dl className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 border-t border-[#EFE8FA] pt-4 sm:grid-cols-2">
          <Item label="Date & Time" Icon={CalendarDays}>
            {when ?? NOT_SET}
          </Item>
          {values.format !== "online" && (
            <Item label="Venue" Icon={MapPin}>
              {values.venue.trim() || NOT_SET}
            </Item>
          )}
          {values.format !== "in-person" && values.link.trim() && (
            <Item label="Online Link" Icon={Link2}>
              {values.link.trim()}
            </Item>
          )}
        </dl>
      </Card>

      <Card id="tickets" Icon={Ticket} title="Tickets" description="Ticket types, prices and availability." onEdit={() => onEdit(2)}>
        {on.length === 0 ? (
          <p className="text-[15px]">No tickets are on sale.</p>
        ) : (
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 min-[1700px]:grid-cols-3">
            {on.map((t) => {
              const vip = /vip/i.test(t.name);
              const price = toInt(t.price);
              const qty = toInt(t.quantity);
              return (
                <li key={t.id} className="flex items-center gap-3 rounded-xl border border-[#E4DAF6] p-3">
                  <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", vip ? "bg-[#FFF1D6] text-[#D97706]" : "bg-[#F1EAFE] text-[#6A12B8]")}>
                    {vip ? <Crown className="size-5" aria-hidden /> : <Ticket className="size-5" aria-hidden />}
                  </span>
                  <div className="min-w-0">
                    <p className="break-words font-bold leading-tight text-[#14122B]">{t.name.trim() || "Untitled ticket"}</p>
                    <p className="text-sm text-[#4A4862]">
                      {ticketSettings.paid ? (Number.isNaN(price) ? "\u20A60" : formatNaira(price)) : "Free"} &bull; {Number.isNaN(qty) ? 0 : qty.toLocaleString("en-US")} available
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-3 text-sm text-[#5B5B70]">
          Sales end {salesEnd ?? "at the start of the event"}.{off > 0 && ` ${off} ${off === 1 ? "ticket is" : "tickets are"} off sale.`}
          {!ticketSettings.transfers && " Transfers are off."}
        </p>
      </Card>

      <Card id="settings" Icon={SlidersHorizontal} title="Additional Settings" description="Registration, attendee info, policies and more." onEdit={() => onEdit(3)}>
        <dl className="grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-4 sm:grid-cols-2">
          <Item label="Registration" Icon={UserRound}>
            {settings.requireRegistration ? (settings.requireApproval ? "Required, with approval" : "Required") : "Optional"}
          </Item>
          <Item label="Attendee Info" Icon={ListChecks}>
            {collectedFields(settings).join(", ")}
          </Item>
          <Item label="Visibility" Icon={Eye}>
            {visibility}
          </Item>
          <Item label="Capacity" Icon={Users}>
            {Number.isNaN(limit) ? "No limit" : `${limit.toLocaleString("en-US")} attendees`}
          </Item>
          <Item label="Check-in" Icon={QrCode}>
            {settings.checkIn ? "Enabled" : "Off"}
          </Item>
          <Item label="Certificates" Icon={Award}>
            {settings.certificates ? "Enabled" : "Off"}
          </Item>
          <Item label="Post-event Survey" Icon={BarChart3}>
            {settings.survey ? "Enabled" : "Off"}
          </Item>
          <Item label="Policies" Icon={FileText}>
            {policies ? `${policies} of ${POLICIES.length} added` : "None added"}
          </Item>
        </dl>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={onBack}
          className="flex h-12 items-center gap-2 rounded-xl border border-[#E4DAF6] bg-white px-6 text-sm font-bold text-[#14122B] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
        >
          <ArrowLeft className="size-4" aria-hidden /> Back: Additional Settings
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={onPublish}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] px-8 text-sm font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:opacity-70"
        >
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Rocket className="size-4" aria-hidden />} {pending ? "Publishing\u2026" : "Publish Event"}
        </button>
      </div>
    </div>
  );
}
