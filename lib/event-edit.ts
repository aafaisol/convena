import "server-only";

import { connection } from "next/server";
import { notFound } from "next/navigation";

import { CATEGORY_SLUG } from "@/lib/event-categories";
import { createClient } from "@/lib/supabase/server";
import type { EventValues } from "@/lib/validation/event";

export type EditableEvent = {
  slug: string;
  /** Raw database status */
  status: string;
  values: EventValues;
  bannerUrl: string | null;
  /** Number of ticket types that could be sold once published */
  activeTickets: number;
};

const safeZone = (tz: string | null) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz ?? "Africa/Lagos" });
    return tz ?? "Africa/Lagos";
  } catch {
    return "Africa/Lagos";
  }
};

/** "2027-03-14T08:30:00Z" -> { date: "2027-03-14", time: "09:30" } in the event's own zone. */
export function zonedParts(iso: string | null, timeZone: string) {
  if (!iso) return { date: "", time: "" };
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso));
  const g = (t: string) => parts.find((p) => p.type === t)!.value;
  return { date: `${g("year")}-${g("month")}-${g("day")}`, time: `${g("hour")}:${g("minute")}` };
}

/** The signed-in organizer's event, shaped for the edit form. Anyone else gets a 404. */
export async function getEventForEdit(slug: string): Promise<EditableEvent> {
  await connection();
  const supabase = await createClient();
  const { data: ev } = await supabase
    .from("events")
    .select("id, slug, title, description, category_id, format, venue_name, online_url, starts_at, ends_at, timezone, status, banner_url")
    .eq("slug", slug)
    .maybeSingle();
  if (!ev) notFound();
  const { data: mine } = await supabase.rpc("can_manage_event", { p_event_id: ev.id });
  if (!mine) notFound();

  let category = "";
  if (ev.category_id) {
    const { data: cat } = await supabase.from("categories").select("slug").eq("id", ev.category_id).maybeSingle();
    category = Object.entries(CATEGORY_SLUG).find(([, v]) => v === cat?.slug)?.[0] ?? "";
  }
  const { data: types } = await supabase.from("ticket_types").select("id").eq("event_id", ev.id).eq("status", "active");

  const tz = safeZone(ev.timezone);
  const start = zonedParts(ev.starts_at, tz);
  const end = zonedParts(ev.ends_at, tz);
  return {
    slug: ev.slug,
    status: ev.status,
    bannerUrl: ev.banner_url ?? null,
    activeTickets: types?.length ?? 0,
    values: {
      title: ev.title ?? "",
      category,
      format: ev.format === "online" || ev.format === "hybrid" ? ev.format : "in-person",
      description: ev.description ?? "",
      startDate: start.date,
      startTime: start.time || "10:00",
      endDate: end.date,
      endTime: end.time || "17:00",
      venue: ev.venue_name ?? "",
      link: ev.online_url ?? "",
    },
  };
}
