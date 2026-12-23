import { CalendarDays, Check, Crown, Eye, MapPin, Sparkles, Ticket, Users, Video } from "lucide-react";

import { formatNaira, type EventCategory } from "@/lib/dashboard-data";
import { EVENT_CATEGORIES, EVENT_FORMATS, slotLabel, type EventValues } from "@/lib/validation/event";
import { toInt, type TicketDraft } from "@/lib/validation/tickets";
import { cn } from "@/lib/utils";

import { CATEGORY } from "./event-visuals";
import { RichText } from "./rich-text";

const dateFormat = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function formatDay(value: string) {
  return value ? dateFormat.format(new Date(`${value}T00:00:00Z`)) : "";
}

function when(v: EventValues) {
  if (!v.startDate) return null;
  const start = `${formatDay(v.startDate)} \u2022 ${slotLabel(v.startTime)}`;
  if (!v.endDate) return start;
  if (v.endDate === v.startDate) return `${start} \u2013 ${slotLabel(v.endTime)}`;
  return `${start} \u2013 ${shortDate.format(new Date(`${v.endDate}T00:00:00Z`))}, ${slotLabel(v.endTime)}`;
}

export function EventPreview({ values, bannerUrl, tickets, paid = true }: { values: EventValues; bannerUrl: string | null; tickets?: TicketDraft[]; paid?: boolean }) {
  const category = EVENT_CATEGORIES.find((c) => c.value === values.category);
  const format = EVENT_FORMATS.find((f) => f.value === values.format);
  const visual = category ? CATEGORY[category.value as EventCategory] : null;
  const FormatIcon = values.format === "online" ? Video : Users;
  const schedule = when(values);
  const place = values.format === "online" ? "Online event" : values.venue.trim();

  return (
    <section aria-labelledby="preview-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#F1EAFE] text-[#6A12B8]">
          <Eye className="size-5" aria-hidden />
        </span>
        <div>
          <h2 id="preview-title" className="text-lg font-extrabold leading-tight text-[#14122B]">
            Event Preview
          </h2>
          <p className="text-sm text-[#5B5B70]">This is how your event will appear to attendees.</p>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl">
        {bannerUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- a blob: preview URL, so next/image can't optimise it
          <img src={bannerUrl} alt="Your event banner" className="aspect-[2/1] w-full object-cover" />
        ) : (
          <div className={cn("relative flex aspect-[2/1] flex-col justify-end bg-gradient-to-br p-5", visual?.gradient ?? "from-[#3E0A78] to-[#6D28F2]")}>
            {visual && <visual.Icon aria-hidden className="absolute right-5 top-5 size-14 text-white/25" strokeWidth={1.25} />}
            <p className="text-xs font-bold uppercase tracking-widest text-white/70">Convena</p>
            <p className="mt-1 break-words text-2xl font-extrabold leading-tight text-white sm:text-3xl">{values.title.trim() || "Your event title"}</p>
          </div>
        )}
      </div>

      <h3 className={cn("mt-4 break-words text-2xl font-extrabold leading-tight", values.title.trim() ? "text-[#14122B]" : "text-[#8A86A0]")}>{values.title.trim() || "Your event title"}</h3>

      <ul className="mt-3 space-y-2 text-[15px]">
        <li className="flex items-start gap-3">
          <CalendarDays className="mt-0.5 size-5 shrink-0 text-[#6A12B8]" aria-hidden />
          <span className={schedule ? "text-[#14122B]" : "text-[#8A86A0]"}>{schedule ?? "Date and time to be set"}</span>
        </li>
        <li className="flex items-start gap-3">
          <MapPin className="mt-0.5 size-5 shrink-0 text-[#6A12B8]" aria-hidden />
          <span className={cn("break-words", place ? "text-[#14122B]" : "text-[#8A86A0]")}>
            {place || "Venue to be set"}
            {values.format === "hybrid" && values.venue.trim() && <span className="text-[#5B5B70]"> (also online)</span>}
          </span>
        </li>
      </ul>

      {(category || format) && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {category && visual && (
            <li className="inline-flex items-center gap-1.5 rounded-full bg-[#F1EAFE] px-3 py-1.5 text-sm font-semibold text-[#14122B]">
              <visual.Icon className="size-4" aria-hidden /> {category.label}
            </li>
          )}
          {format && (
            <li className="inline-flex items-center gap-1.5 rounded-full bg-[#F1EAFE] px-3 py-1.5 text-sm font-semibold text-[#14122B]">
              <FormatIcon className="size-4" aria-hidden /> {format.label}
            </li>
          )}
        </ul>
      )}

      <div className="mt-4 text-[15px] leading-relaxed text-[#14122B]">
        {values.description.trim() ? <RichText text={values.description} /> : <p className="text-[#8A86A0]">Your description will show here.</p>}
      </div>

      {tickets && tickets.some((t) => t.active) && (
        <ul className="mt-5 divide-y divide-[#EFE8FA] border-t border-[#EFE8FA]" aria-label="Tickets">
          {tickets
            .filter((t) => t.active)
            .map((t) => {
              const vip = /vip/i.test(t.name);
              const price = toInt(t.price);
              return (
                <li key={t.id} className="flex items-center gap-3 py-3">
                  <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", vip ? "bg-[#FFF1D6] text-[#D97706]" : "bg-[#F1EAFE] text-[#6A12B8]")}>
                    {vip ? <Crown className="size-5" aria-hidden /> : <Ticket className="size-5" aria-hidden />}
                  </span>
                  <span className="min-w-0 flex-1 break-words font-bold text-[#14122B]">{t.name.trim() || "Untitled ticket"}</span>
                  <span className="shrink-0 font-extrabold text-[#14122B]">{paid ? (Number.isNaN(price) ? "\u20A60" : formatNaira(price)) : "Free"}</span>
                </li>
              );
            })}
        </ul>
      )}
    </section>
  );
}

export function QuickTips() {
  const tips = [
    "Use a clear and engaging event title.",
    "Add a high-quality banner (1920 × 960px) for the best look.",
    "Provide a concise and compelling description.",
    "Double-check your date, time and venue before publishing.",
  ];
  return (
    <section aria-labelledby="tips-title" className="rounded-2xl bg-[#F1EAFE] p-4 sm:p-5">
      <h2 id="tips-title" className="flex items-center gap-2 text-lg font-extrabold text-[#5B1FD1]">
        <Sparkles className="size-5" aria-hidden /> Quick Tips
      </h2>
      <ul className="mt-3 space-y-2.5">
        {tips.map((t) => (
          <li key={t} className="flex items-start gap-3 text-sm text-[#14122B]">
            <Check className="mt-0.5 size-4 shrink-0 text-[#6A12B8]" aria-hidden /> {t}
          </li>
        ))}
      </ul>
    </section>
  );
}

