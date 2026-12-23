import { CalendarDays, CheckCircle2, Eye, MapPin, Settings, Ticket, Users, Video } from "lucide-react";

import { slotLabel, type EventValues } from "@/lib/validation/event";
import { toInt, ticketTotals, type TicketDraft, type TicketSettings } from "@/lib/validation/tickets";
import { collectedFields, POLICIES, VISIBILITY, type AdditionalSettings } from "@/lib/validation/event-settings";

import { formatDay } from "./event-preview";

export function EventSummaryPanel({ values, bannerUrl, tickets, ticketSettings, settings }: { values: EventValues; bannerUrl: string | null; tickets: TicketDraft[]; ticketSettings: TicketSettings; settings: AdditionalSettings }) {
  const totals = ticketTotals(tickets, ticketSettings.paid);
  const limit = ticketSettings.limitOn ? toInt(ticketSettings.limit) : Number.NaN;
  const attendees = Number.isNaN(limit) ? totals.quantity : totals.quantity > 0 ? Math.min(limit, totals.quantity) : limit;
  const when = values.startDate ? `${formatDay(values.startDate)} \u2022 ${slotLabel(values.startTime)}${values.endDate === values.startDate ? ` \u2013 ${slotLabel(values.endTime)}` : ""}` : "Date to be set";
  const place = values.format === "online" ? "Online event" : values.venue.trim() || "Venue to be set";
  const PlaceIcon = values.format === "online" ? Video : MapPin;
  const visibility = VISIBILITY.find((v) => v.value === settings.visibility)!;
  const policiesAdded = POLICIES.filter((p) => settings.policies[p.key].trim()).length;

  const rows: string[] = [];
  rows.push(settings.requireRegistration ? "Registration required" : "Registration optional");
  if (settings.requireRegistration && settings.requireApproval) rows.push("Organizer approval required");
  if (settings.waitlist) rows.push("Waitlist enabled");
  rows.push(`Collecting: ${collectedFields(settings).join(", ")}`);
  if (ticketSettings.limitOn && !Number.isNaN(limit)) rows.push(`Capacity limit: ${limit.toLocaleString("en-US")}`);
  if (settings.checkIn) rows.push("Check-in enabled");
  if (settings.certificates) rows.push("Certificates enabled");
  if (settings.survey) rows.push("Post-event survey enabled");
  if (policiesAdded) rows.push(`${policiesAdded} ${policiesAdded === 1 ? "policy" : "policies"} added`);

  return (
    <section aria-labelledby="es-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
          <CalendarDays className="size-6" aria-hidden />
        </span>
        <div>
          <h2 id="es-title" className="text-lg font-extrabold leading-tight text-[#14122B]">
            Event Summary
          </h2>
          <p className="text-sm text-[#5B5B70]">A quick look at your event setup.</p>
        </div>
      </div>

      <div className="relative mt-4 aspect-[2/1] overflow-hidden rounded-2xl bg-gradient-to-br from-[#3E0A78] to-[#6D28F2]">
        {bannerUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- a blob: preview URL, so next/image can't optimise it
          <img src={bannerUrl} alt="" className="absolute inset-0 size-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
        <p className="absolute inset-x-0 bottom-0 break-words p-4 text-2xl font-extrabold leading-tight text-white">{values.title.trim() || "Your event title"}</p>
      </div>

      <ul className="mt-4 space-y-3 text-[15px] text-[#14122B]">
        <li className="flex items-start gap-3">
          <CalendarDays className="mt-0.5 size-5 shrink-0 text-[#6A12B8]" aria-hidden /> <span className="min-w-0 break-words">{when}</span>
        </li>
        <li className="flex items-start gap-3">
          <PlaceIcon className="mt-0.5 size-5 shrink-0 text-[#6A12B8]" aria-hidden /> <span className="min-w-0 break-words">{place}</span>
        </li>
        <li className="flex items-start gap-3">
          <Ticket className="mt-0.5 size-5 shrink-0 text-[#6A12B8]" aria-hidden /> {totals.types} Ticket {totals.types === 1 ? "Type" : "Types"}
        </li>
        <li className="flex items-start gap-3">
          <Users className="mt-0.5 size-5 shrink-0 text-[#6A12B8]" aria-hidden /> {attendees > 0 ? `Up to ${attendees.toLocaleString("en-US")} Attendees` : "Attendance not set"}
        </li>
        <li className="flex items-start gap-3">
          <Eye className="mt-0.5 size-5 shrink-0 text-[#6A12B8]" aria-hidden /> {visibility.badge}
        </li>
      </ul>

      <hr className="my-4 border-[#EFE8FA]" />

      <h3 className="flex items-center gap-2 font-extrabold text-[#14122B]">
        <Settings className="size-5 text-[#6A12B8]" aria-hidden /> Settings Highlights
      </h3>
      <ul className="mt-3 space-y-2.5 text-[15px] text-[#14122B]">
        {rows.map((r) => (
          <li key={r} className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#0B7A3B]" aria-hidden /> <span className="min-w-0 break-words">{r}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
