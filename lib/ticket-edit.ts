import "server-only";

import { connection } from "next/server";
import { notFound } from "next/navigation";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { EMPTY_TICKET_TYPE, TT_CATEGORIES, type EventWindow, type TicketTypeValues } from "@/lib/validation/ticket-type";

export type EditableTicket = {
  id: string;
  slug: string;
  eventTitle: string;
  status: string;
  sold: number;
  hasAccessCode: boolean;
  values: TicketTypeValues;
  window: EventWindow;
  takenNames: string[];
};

/** "2027-03-14T08:30:00Z" -> { date, time } in the given zone. */
export function localParts(iso: string | null, timeZone: string) {
  if (!iso) return { date: "", time: "" };
  const f = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso));
  const g = (t: string) => f.find((p) => p.type === t)!.value;
  return { date: `${g("year")}-${g("month")}-${g("day")}`, time: `${g("hour")}:${g("minute")}` };
}

const withCommas = (n: number) => (n ? n.toLocaleString("en-US") : "");

/** One of the signed-in organizer's ticket types, shaped for the edit form. Anyone else gets a 404. */
export async function getTicketForEdit(id: string): Promise<EditableTicket> {
  await connection();
  if (!z.string().uuid().safeParse(id).success) notFound();
  const supabase = await createClient();
  const { data: t } = await supabase
    .from("ticket_types")
    .select("id, event_id, name, description, category, price_kobo, quantity, unlimited, sales_start, sales_end, early_bird_price_kobo, early_bird_ends_at, min_per_order, max_per_order, requires_approval, transferable, note, status")
    .eq("id", id)
    .maybeSingle();
  if (!t) notFound();
  const { data: ev } = await supabase.from("events").select("id, slug, title, starts_at, ends_at, timezone, status").eq("id", t.event_id).maybeSingle();
  if (!ev) notFound();
  const { data: mine } = await supabase.rpc("can_manage_event", { p_event_id: ev.id });
  if (!mine) notFound();

  const [{ count: sold }, { data: codes }, { data: others }] = await Promise.all([
    supabase.from("tickets").select("id", { count: "exact", head: true }).eq("ticket_type_id", t.id),
    supabase.from("ticket_access_codes").select("ticket_type_id").eq("ticket_type_id", t.id).limit(1),
    supabase.from("ticket_types").select("id, name").eq("event_id", ev.id),
  ]);

  let tz = ev.timezone || "Africa/Lagos";
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
  } catch {
    tz = "Africa/Lagos";
  }
  const st = localParts(ev.starts_at, tz);
  const en = localParts(ev.ends_at, tz);
  const ss = localParts(t.sales_start, tz);
  const se = localParts(t.sales_end, tz);
  const eb = localParts(t.early_bird_ends_at, tz);
  const category = TT_CATEGORIES.some((c) => c.value === t.category) ? (t.category as TicketTypeValues["category"]) : "";
  const hasEarlyBird = t.early_bird_price_kobo != null && !!t.early_bird_ends_at;
  const limitOn = !(Number(t.min_per_order) === 1 && Number(t.max_per_order) >= 20);

  return {
    id: t.id,
    slug: ev.slug,
    eventTitle: ev.title,
    status: t.status,
    sold: sold ?? 0,
    hasAccessCode: !!codes?.length,
    takenNames: (others ?? []).filter((o) => o.id !== t.id).map((o) => o.name),
    window: { startDate: st.date, startTime: st.time || "09:00", endDate: en.date || st.date, endTime: en.time || "17:00", title: ev.title },
    values: {
      ...EMPTY_TICKET_TYPE,
      name: t.name ?? "",
      category,
      description: t.description ?? "",
      price: withCommas(Number(t.price_kobo) / 100),
      quantity: t.unlimited ? "" : withCommas(Number(t.quantity)),
      unlimited: !!t.unlimited,
      salesStartDate: ss.date,
      salesStartTime: ss.time || EMPTY_TICKET_TYPE.salesStartTime,
      salesEndDate: se.date,
      salesEndTime: se.time || EMPTY_TICKET_TYPE.salesEndTime,
      earlyBird: hasEarlyBird,
      earlyBirdPrice: hasEarlyBird ? withCommas(Number(t.early_bird_price_kobo) / 100) : "",
      earlyBirdEndDate: hasEarlyBird ? eb.date : "",
      earlyBirdEndTime: hasEarlyBird ? eb.time : EMPTY_TICKET_TYPE.earlyBirdEndTime,
      limitOn,
      minPerOrder: String(t.min_per_order ?? 1),
      maxPerOrder: String(t.max_per_order ?? 5),
      approval: !!t.requires_approval,
      transfers: !!t.transferable,
      accessCode: "",
      note: t.note ?? "",
    },
  };
}
