"use server";

import { updateTag } from "next/cache";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { zonedToUtcIso } from "@/lib/tz";
import { TT_MAX_PER_ORDER } from "@/lib/validation/ticket-type";

export type Result = { ok: true } | { ok: false; error: string };

const slugSchema = z.string().min(1).max(120);

/** The signed-in organizer's own event. Everything below changes data as that organizer, so row-level security applies too. */
async function own(slug: string) {
  if (!(await getSessionUser())) return { ok: false as const, error: "Your session has expired. Log in again." };
  const supabase = await createClient();
  const { data: ev } = await supabase.from("events").select("id, slug, status, ends_at, starts_at, timezone").eq("slug", slug).maybeSingle();
  if (!ev) return { ok: false as const, error: "We couldn't find that event." };
  const { data: mine } = await supabase.rpc("can_manage_event", { p_event_id: ev.id });
  if (!mine) return { ok: false as const, error: "You can't change this event." };
  if (ev.status === "cancelled") return { ok: false as const, error: "This event was cancelled." };
  return { ok: true as const, supabase, ev };
}

function refreshPublic(slug: string) {
  updateTag("public-events");
  updateTag(`event-${slug}`);
}

/** Pause or resume sales of one ticket type. */
export async function setTicketTypeSales(raw: { slug: string; typeId: string; on: boolean }): Promise<Result> {
  const p = z.object({ slug: slugSchema, typeId: z.string().uuid(), on: z.boolean() }).safeParse(raw);
  if (!p.success) return { ok: false, error: "Something is wrong with that request." };
  const o = await own(p.data.slug);
  if (!o.ok) return o;
  const { data, error } = await o.supabase
    .from("ticket_types")
    .update({ status: p.data.on ? "active" : "paused" })
    .eq("id", p.data.typeId)
    .eq("event_id", o.ev.id)
    .in("status", ["active", "paused"])
    .select("id");
  if (error || !data?.length) return { ok: false, error: "We couldn't change that ticket. Draft tickets have to be published first." };
  refreshPublic(p.data.slug);
  return { ok: true };
}

/** The master switch: pause or resume every ticket type of the event at once. Draft tickets are left alone. */
export async function setEventSales(raw: { slug: string; on: boolean }): Promise<Result> {
  const p = z.object({ slug: slugSchema, on: z.boolean() }).safeParse(raw);
  if (!p.success) return { ok: false, error: "Something is wrong with that request." };
  const o = await own(p.data.slug);
  if (!o.ok) return o;
  const { error } = await o.supabase
    .from("ticket_types")
    .update({ status: p.data.on ? "active" : "paused" })
    .eq("event_id", o.ev.id)
    .in("status", ["active", "paused"]);
  if (error) return { ok: false, error: "We couldn't change ticket sales. Try again." };
  refreshPublic(p.data.slug);
  return { ok: true };
}

const period = z.object({
  slug: slugSchema,
  startDate: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
});

/** Set when ticket sales open and close, for every ticket type of the event. */
export async function setEventSalesPeriod(raw: unknown): Promise<Result> {
  const p = period.safeParse(raw);
  if (!p.success) return { ok: false, error: "Choose when sales end." };
  const o = await own(p.data.slug);
  if (!o.ok) return o;
  const tz = o.ev.timezone || "Africa/Lagos";
  const start = p.data.startDate ? zonedToUtcIso(p.data.startDate, p.data.startTime, tz) : null;
  const end = zonedToUtcIso(p.data.endDate, p.data.endTime, tz);
  if (start && end <= start) return { ok: false, error: "Sales must end after they start." };
  const eventEnd = o.ev.ends_at ?? o.ev.starts_at;
  if (eventEnd && end > eventEnd) return { ok: false, error: "Sales can't run past the end of the event." };
  const { error } = await o.supabase.from("ticket_types").update({ sales_start: start, sales_end: end }).eq("event_id", o.ev.id);
  if (error) return { ok: false, error: "We couldn't save the sales period. Try again." };
  refreshPublic(p.data.slug);
  return { ok: true };
}

/** The most tickets one buyer can take in a single order, for every ticket type of the event. */
export async function setEventPurchaseLimit(raw: { slug: string; max: number }): Promise<Result> {
  const p = z.object({ slug: slugSchema, max: z.number().int().min(1).max(TT_MAX_PER_ORDER) }).safeParse(raw);
  if (!p.success) return { ok: false, error: `Choose a number from 1 to ${TT_MAX_PER_ORDER}.` };
  const o = await own(p.data.slug);
  if (!o.ok) return o;
  const { data: mins } = await o.supabase.from("ticket_types").select("name, min_per_order").eq("event_id", o.ev.id);
  const clash = (mins ?? []).find((t) => t.min_per_order > p.data.max);
  if (clash) return { ok: false, error: `${clash.name} needs at least ${clash.min_per_order} per order, so the limit can't be lower than that.` };
  const { error } = await o.supabase.from("ticket_types").update({ max_per_order: p.data.max }).eq("event_id", o.ev.id);
  if (error) return { ok: false, error: "We couldn't save the limit. Try again." };
  refreshPublic(p.data.slug);
  return { ok: true };
}
