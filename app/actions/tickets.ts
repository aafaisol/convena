"use server";

import { createHash } from "node:crypto";

import { updateTag } from "next/cache";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { zonedToUtcIso } from "@/lib/tz";
import { TT_MAX_PER_ORDER, TT_MAX_QTY, toNum, validateTicketType, type EventWindow } from "@/lib/validation/ticket-type";
import type { FieldErrors } from "@/lib/validation/organizer";

const input = z.object({
  intent: z.enum(["draft", "publish"]),
  slug: z.string().max(100),
  values: z.object({
    name: z.string().max(500),
    category: z.enum(["general", "vip", "student", "early-bird", "group", ""]),
    description: z.string().max(2000),
    price: z.string().max(20),
    quantity: z.string().max(20),
    unlimited: z.boolean(),
    salesStartDate: z.string().max(10),
    salesStartTime: z.string().max(5),
    salesEndDate: z.string().max(10),
    salesEndTime: z.string().max(5),
    earlyBird: z.boolean(),
    earlyBirdPrice: z.string().max(20),
    earlyBirdEndDate: z.string().max(10),
    earlyBirdEndTime: z.string().max(5),
    limitOn: z.boolean(),
    minPerOrder: z.string().max(10),
    maxPerOrder: z.string().max(10),
    approval: z.boolean(),
    transfers: z.boolean(),
    accessCode: z.string().max(100),
    note: z.string().max(2000),
  }),
});

export type CreateTicketTypeResult = { ok: true; intent: "draft" | "publish" } | { ok: false; errors: FieldErrors };

export async function createTicketType(raw: unknown): Promise<CreateTicketTypeResult> {
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: { form: "We couldn't read that ticket. Refresh the page and try again." } };
  const { intent, slug, values } = parsed.data;

  const user = await getSessionUser();
  if (!user) return { ok: false, errors: { form: "Your session has expired. Log in again to save this ticket." } };
  const supabase = await createClient();

  // RLS means this only finds the signed-in organizer's own events.
  const { data: event } = await supabase
    .from("events")
    .select("id, title, status, starts_at, ends_at, timezone, ticket_types(name, sort_order)")
    .eq("slug", slug)
    .maybeSingle();
  if (!event || event.status === "cancelled") return { ok: false, errors: { form: "Choose an event for this ticket." } };

  const tz = event.timezone || "Africa/Lagos";
  const local = (iso: string | null) => {
    if (!iso) return { date: "", time: "" };
    const f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso));
    const g = (t: string) => f.find((p) => p.type === t)!.value;
    return { date: `${g("year")}-${g("month")}-${g("day")}`, time: `${g("hour")}:${g("minute")}` };
  };
  const st = local(event.starts_at);
  const en = local(event.ends_at);
  const window: EventWindow = { startDate: st.date, startTime: st.time || "09:00", endDate: en.date || st.date, endTime: en.time || "17:00", title: event.title };
  const existing = (event.ticket_types ?? []) as { name: string; sort_order: number }[];

  const errors = validateTicketType(values as Parameters<typeof validateTicketType>[0], intent, { window, takenNames: existing.map((t) => t.name) });
  if (Object.keys(errors).length) return { ok: false, errors };

  const price = toNum(values.price);
  const qty = toNum(values.quantity);
  const at = (date: string, time: string) => (date ? zonedToUtcIso(date, time || "00:00", tz) : null);
  const ebPrice = toNum(values.earlyBirdPrice);
  // A draft can be half filled in; only keep early bird pricing when it makes sense.
  const earlyBird = values.earlyBird && values.earlyBirdEndDate && !Number.isNaN(ebPrice) && !Number.isNaN(price) && ebPrice < price;

  const minPer = toNum(values.minPerOrder);
  const maxPer = toNum(values.maxPerOrder);
  const perOrder = values.limitOn && minPer >= 1 && maxPer >= minPer ? { min: minPer, max: maxPer } : { min: 1, max: TT_MAX_PER_ORDER };

  const { data: created, error } = await supabase
    .from("ticket_types")
    .insert({
      event_id: event.id,
      name: values.name.trim(),
      description: values.description.trim() || null,
      category: values.category || null,
      price_kobo: (Number.isNaN(price) ? 0 : price) * 100,
      // "Unlimited" is stored as the largest allowed quantity plus a flag.
      unlimited: values.unlimited,
      quantity: values.unlimited ? TT_MAX_QTY : Number.isNaN(qty) || qty < 1 ? 1 : qty,
      sales_start: at(values.salesStartDate, values.salesStartTime),
      sales_end: at(values.salesEndDate, values.salesEndTime),
      early_bird_price_kobo: earlyBird ? ebPrice * 100 : null,
      early_bird_ends_at: earlyBird ? at(values.earlyBirdEndDate, values.earlyBirdEndTime) : null,
      min_per_order: perOrder.min,
      max_per_order: perOrder.max,
      requires_approval: values.approval,
      transferable: values.transfers,
      note: values.note.trim() || null,
      status: intent === "publish" ? "active" : "hidden",
      sort_order: existing.reduce((m, t) => Math.max(m, t.sort_order + 1), 0),
    })
    .select("id")
    .single();
  if (error || !created) {
    console.error("[createTicketType] insert failed:", error?.message);
    return { ok: false, errors: { form: "We couldn't save the ticket. Please try again." } };
  }

  // The access code is never stored as typed, and lives in a table buyers can't read.
  if (values.accessCode.trim()) {
    const code = values.accessCode.trim().toUpperCase();
    const hash = createHash("sha256").update(`${created.id}:${code}`).digest("hex");
    const { error: codeError } = await supabase.from("ticket_access_codes").insert({ ticket_type_id: created.id, code_hash: hash });
    if (codeError) {
      console.error("[createTicketType] access code failed:", codeError.message);
      await supabase.from("ticket_types").delete().eq("id", created.id);
      return { ok: false, errors: { form: "We couldn't save the access code. Please try again." } };
    }
  }

  updateTag("public-events");
  return { ok: true, intent };
}

const updateInput = z.object({
  id: z.string().uuid(),
  intent: z.enum(["draft", "publish"]),
  removeAccessCode: z.boolean(),
  values: input.shape.values,
});

export type UpdateTicketTypeResult = { ok: true } | { ok: false; errors: FieldErrors };

/** Save changes to one of the organizer's own ticket types. A draft ticket goes on sale when saved with "publish". */
export async function updateTicketType(raw: unknown): Promise<UpdateTicketTypeResult> {
  const parsed = updateInput.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: { form: "We couldn't read that ticket. Refresh the page and try again." } };
  const { id, intent, values, removeAccessCode } = parsed.data;

  const user = await getSessionUser();
  if (!user) return { ok: false, errors: { form: "Your session has expired. Log in again to save this ticket." } };
  const supabase = await createClient();

  const { data: ticket } = await supabase.from("ticket_types").select("id, event_id, status").eq("id", id).maybeSingle();
  if (!ticket) return { ok: false, errors: { form: "We couldn't find that ticket." } };
  const { data: event } = await supabase.from("events").select("id, slug, title, status, starts_at, ends_at, timezone").eq("id", ticket.event_id).maybeSingle();
  if (!event) return { ok: false, errors: { form: "We couldn't find that ticket's event." } };
  const { data: mine } = await supabase.rpc("can_manage_event", { p_event_id: event.id });
  if (!mine) return { ok: false, errors: { form: "You can't change this ticket." } };
  if (event.status === "cancelled") return { ok: false, errors: { form: "This event was cancelled, so its tickets can't be edited." } };

  const tz = event.timezone || "Africa/Lagos";
  const local = (iso: string | null) => {
    if (!iso) return { date: "", time: "" };
    const f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso));
    const g = (t: string) => f.find((p) => p.type === t)!.value;
    return { date: `${g("year")}-${g("month")}-${g("day")}`, time: `${g("hour")}:${g("minute")}` };
  };
  const st = local(event.starts_at);
  const en = local(event.ends_at);
  const window: EventWindow = { startDate: st.date, startTime: st.time || "09:00", endDate: en.date || st.date, endTime: en.time || "17:00", title: event.title };

  const { data: others } = await supabase.from("ticket_types").select("id, name").eq("event_id", event.id);
  const takenNames = (others ?? []).filter((o) => o.id !== id).map((o) => o.name);

  const isDraft = ticket.status === "hidden";
  const mode = isDraft ? intent : "publish";
  const errors = validateTicketType(values as Parameters<typeof validateTicketType>[0], mode, { window, takenNames });

  const price = toNum(values.price);
  const qty = toNum(values.quantity);
  // Never drop the quantity below what has already been issued.
  if (!errors.quantity && !values.unlimited && !Number.isNaN(qty)) {
    const { count: sold } = await supabase.from("tickets").select("id", { count: "exact", head: true }).eq("ticket_type_id", id);
    if ((sold ?? 0) > qty) errors.quantity = `${(sold ?? 0).toLocaleString("en-US")} already sold, so use at least ${(sold ?? 0).toLocaleString("en-US")}`;
  }
  if (Object.keys(errors).length) return { ok: false, errors };

  const at = (date: string, time: string) => (date ? zonedToUtcIso(date, time || "00:00", tz) : null);
  const ebPrice = toNum(values.earlyBirdPrice);
  const earlyBird = values.earlyBird && values.earlyBirdEndDate && !Number.isNaN(ebPrice) && !Number.isNaN(price) && ebPrice < price;
  const minPer = toNum(values.minPerOrder);
  const maxPer = toNum(values.maxPerOrder);
  const perOrder = values.limitOn && minPer >= 1 && maxPer >= minPer ? { min: minPer, max: maxPer } : { min: 1, max: TT_MAX_PER_ORDER };

  const patch: Record<string, unknown> = {
    name: values.name.trim(),
    description: values.description.trim() || null,
    category: values.category || null,
    price_kobo: (Number.isNaN(price) ? 0 : price) * 100,
    unlimited: values.unlimited,
    quantity: values.unlimited ? TT_MAX_QTY : Number.isNaN(qty) || qty < 1 ? 1 : qty,
    sales_start: at(values.salesStartDate, values.salesStartTime),
    sales_end: at(values.salesEndDate, values.salesEndTime),
    early_bird_price_kobo: earlyBird ? ebPrice * 100 : null,
    early_bird_ends_at: earlyBird ? at(values.earlyBirdEndDate, values.earlyBirdEndTime) : null,
    min_per_order: perOrder.min,
    max_per_order: perOrder.max,
    requires_approval: values.approval,
    transferable: values.transfers,
    note: values.note.trim() || null,
  };
  if (isDraft && intent === "publish") patch.status = "active";

  const { data: saved, error } = await supabase.from("ticket_types").update(patch).eq("id", id).select("id");
  if (error || !saved?.length) {
    console.error("[updateTicketType] failed:", error?.message);
    return { ok: false, errors: { form: "We couldn't save your changes. Please try again." } };
  }

  // A new code replaces the old one. Codes are stored hashed, so they can't be shown again.
  const code = values.accessCode.trim().toUpperCase();
  if (code || removeAccessCode) {
    const { error: delError } = await supabase.from("ticket_access_codes").delete().eq("ticket_type_id", id);
    if (delError) return { ok: false, errors: { form: "Your changes were saved, but the access code couldn't be updated. Please try again." } };
  }
  if (code) {
    const hash = createHash("sha256").update(`${id}:${code}`).digest("hex");
    const { error: codeError } = await supabase.from("ticket_access_codes").insert({ ticket_type_id: id, code_hash: hash });
    if (codeError) {
      console.error("[updateTicketType] access code failed:", codeError.message);
      return { ok: false, errors: { form: "Your changes were saved, but the access code couldn't be updated. Please try again." } };
    }
  }

  updateTag("public-events");
  updateTag(`event-${event.slug}`);
  return { ok: true };
}
