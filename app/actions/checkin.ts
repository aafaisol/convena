"use server";

import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type ScanOutcome = "success" | "duplicate" | "invalid" | "wrong_event" | "cancelled";
export type CheckInResult =
  | { ok: true; outcome: ScanOutcome; ticketId: string | null; name: string | null; ticketType: string | null; checkedInAt: string | null }
  | { ok: false; error: string };

const slugSchema = z.string().min(1).max(120);

/** The signed-in organizer's own event (row-level security hides everyone else's). */
async function ownEvent(slug: string) {
  const user = await getSessionUser();
  if (!user) return { ok: false as const, error: "Your session has expired. Log in again." };
  const supabase = await createClient();
  const { data } = await supabase.from("events").select("id").eq("slug", slug).maybeSingle();
  if (!data) return { ok: false as const, error: "We couldn't find that event." };
  return { ok: true as const, supabase, eventId: data.id as string };
}

/** One scan or manual check-in. The database function does the real work: it marks the ticket used exactly once and logs every attempt. */
export async function checkInTicket(raw: { slug: string; code: string; method: "qr" | "manual" | "search" }): Promise<CheckInResult> {
  const p = z.object({ slug: slugSchema, code: z.string().trim().min(1).max(120), method: z.enum(["qr", "manual", "search"]) }).safeParse(raw);
  if (!p.success) return { ok: false, error: "Enter or scan a ticket code." };
  const ev = await ownEvent(p.data.slug);
  if (!ev.ok) return { ok: false, error: ev.error };

  const { data, error } = await ev.supabase.rpc("check_in_ticket", { p_code: p.data.code, p_event_id: ev.eventId, p_method: p.data.method });
  if (error || !data) {
    console.error("[checkin] rpc failed", error?.message);
    return { ok: false, error: "We couldn't check that ticket. Check your connection and try again." };
  }
  const r = data as { result: ScanOutcome; ticket_id: string | null; holder_name: string | null; checked_in_at: string | null };

  let ticketType: string | null = null;
  let name = r.holder_name;
  if (r.ticket_id) {
    const { data: t } = await ev.supabase.from("tickets").select("holder_name, ticket_types(name), orders(buyer_name)").eq("id", r.ticket_id).maybeSingle();
    const one = <T,>(v: T | T[] | null | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;
    ticketType = one(t?.ticket_types as { name: string } | { name: string }[] | null)?.name ?? null;
    name = name || t?.holder_name || one(t?.orders as { buyer_name: string } | { buyer_name: string }[] | null)?.buyer_name || null;
  }
  return { ok: true, outcome: r.result, ticketId: r.ticket_id, name, ticketType, checkedInAt: r.checked_in_at };
}

/** Check several attendees in from the list (by ticket id). */
export async function checkInTickets(raw: { slug: string; ids: string[] }): Promise<{ ok: true; done: string[]; skipped: number } | { ok: false; error: string }> {
  const p = z.object({ slug: slugSchema, ids: z.array(z.string().uuid()).min(1).max(200) }).safeParse(raw);
  if (!p.success) return { ok: false, error: "Choose at least one attendee." };
  const ev = await ownEvent(p.data.slug);
  if (!ev.ok) return { ok: false, error: ev.error };
  const { data: rows } = await ev.supabase.from("tickets").select("id, code").eq("event_id", ev.eventId).in("id", p.data.ids);
  const done: string[] = [];
  let skipped = 0;
  for (const t of rows ?? []) {
    const { data, error } = await ev.supabase.rpc("check_in_ticket", { p_code: t.code, p_event_id: ev.eventId, p_method: "manual" });
    const res = (data as { result?: string } | null)?.result;
    if (!error && (res === "success" || res === "duplicate")) done.push(t.id);
    else skipped++;
  }
  return { ok: true, done, skipped };
}

/** Put wrongly checked-in tickets back to "not checked in". */
export async function undoCheckIn(raw: { slug: string; ids: string[] }): Promise<{ ok: true } | { ok: false; error: string }> {
  const p = z.object({ slug: slugSchema, ids: z.array(z.string().uuid()).min(1).max(200) }).safeParse(raw);
  if (!p.success) return { ok: false, error: "Choose an attendee." };
  const ev = await ownEvent(p.data.slug);
  if (!ev.ok) return { ok: false, error: ev.error };
  const { error } = await ev.supabase.rpc("undo_check_in", { p_event_id: ev.eventId, p_ticket_ids: p.data.ids });
  if (error) {
    console.error("[checkin] undo failed", error.message);
    return { ok: false, error: "We couldn't undo that check-in. Try again." };
  }
  return { ok: true };
}
