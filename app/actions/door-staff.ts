"use server";

import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { hashPin, hashToken, lookupPass, newPin, newToken, passExpiry, requireUnlocked, shortName, startSession, tryPin } from "@/lib/scanner-pass";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ScanOutcome } from "@/app/actions/checkin";

/* ---------------------------- Organizer side ---------------------------- */

export type PassRow = { id: string; label: string; expiresAt: string; revokedAt: string | null; lastUsedAt: string | null; createdAt: string; active: boolean };

/** The signed-in person must manage this event (the database function says so; we don't trust the browser). */
async function manage(slug: string) {
  const user = await getSessionUser();
  if (!user) return { ok: false as const, error: "Your session has expired. Log in again." };
  const supabase = await createClient();
  const { data: ev } = await supabase.from("events").select("id, starts_at, ends_at, status").eq("slug", slug).maybeSingle();
  if (!ev) return { ok: false as const, error: "We couldn't find that event." };
  const { data: can } = await supabase.rpc("can_manage_event", { p_event_id: ev.id });
  if (!can) return { ok: false as const, error: "You can't manage this event." };
  return { ok: true as const, user, ev };
}

const slugSchema = z.string().min(1).max(120);

export async function listScannerPasses(slug: string): Promise<{ ok: true; passes: PassRow[] } | { ok: false; error: string }> {
  const m = await manage(slugSchema.parse(slug));
  if (!m.ok) return m;
  const { data, error } = await createAdminClient().from("scanner_passes").select("id, label, expires_at, revoked_at, last_used_at, created_at").eq("event_id", m.ev.id).order("created_at", { ascending: false }).limit(50);
  if (error) return { ok: false, error: "We couldn't load the door staff passes." };
  const now = Date.now();
  return {
    ok: true,
    passes: (data ?? []).map((p) => ({ id: p.id, label: p.label, expiresAt: p.expires_at, revokedAt: p.revoked_at, lastUsedAt: p.last_used_at, createdAt: p.created_at, active: !p.revoked_at && new Date(p.expires_at).getTime() > now })),
  };
}

/** The link token and PIN are returned once, here. Only their hashes are saved, so they can't be shown again. */
export async function createScannerPass(raw: { slug: string; label: string }): Promise<{ ok: true; token: string; pin: string; expiresAt: string; label: string } | { ok: false; error: string }> {
  const p = z.object({ slug: slugSchema, label: z.string().trim().min(1, "Give this pass a name, like “Main gate”.").max(60, "Keep the name under 60 characters.") }).safeParse(raw);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Check the name and try again." };
  const m = await manage(p.data.slug);
  if (!m.ok) return m;
  if (m.ev.status === "cancelled" || m.ev.status === "draft") return { ok: false, error: m.ev.status === "draft" ? "Publish the event before giving door staff access." : "This event was cancelled." };

  const db = createAdminClient();
  const { count } = await db.from("scanner_passes").select("id", { count: "exact", head: true }).eq("event_id", m.ev.id).is("revoked_at", null).gt("expires_at", new Date().toISOString());
  if ((count ?? 0) >= 10) return { ok: false, error: "This event already has 10 active passes. Revoke one you no longer need." };

  const token = newToken();
  const pin = newPin();
  const id = crypto.randomUUID();
  const expiresAt = passExpiry(m.ev.starts_at, m.ev.ends_at).toISOString();
  const { error } = await db.from("scanner_passes").insert({ id, event_id: m.ev.id, label: p.data.label, token_hash: hashToken(token), pin_hash: hashPin(id, pin), expires_at: expiresAt, created_by: m.user.id });
  if (error) {
    console.error("[door-staff] create failed", error.message);
    return { ok: false, error: "We couldn't create the pass. Try again." };
  }
  return { ok: true, token, pin, expiresAt, label: p.data.label };
}

export async function revokeScannerPass(raw: { slug: string; id: string }): Promise<{ ok: true } | { ok: false; error: string }> {
  const p = z.object({ slug: slugSchema, id: z.string().uuid() }).safeParse(raw);
  if (!p.success) return { ok: false, error: "That pass wasn't found." };
  const m = await manage(p.data.slug);
  if (!m.ok) return m;
  const { error } = await createAdminClient().from("scanner_passes").update({ revoked_at: new Date().toISOString() }).eq("id", p.data.id).eq("event_id", m.ev.id).is("revoked_at", null);
  if (error) return { ok: false, error: "We couldn't revoke the pass. Try again." };
  return { ok: true };
}

/* ------------------------------ Door staff ------------------------------ */

export async function unlockScanner(raw: { token: string; pin: string }): Promise<{ ok: true } | { ok: false; error: string }> {
  const p = z.object({ token: z.string().min(20).max(80), pin: z.string().regex(/^\d{6}$/, "The PIN is 6 digits.") }).safeParse(raw);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Enter the 6-digit PIN." };
  const r = await lookupPass(p.data.token);
  if (r.state !== "ok") return { ok: false, error: "This scanner pass is no longer active. Ask the organizer for a new one." };
  const res = await tryPin(r.pass.id, p.data.pin);
  if (res === "locked") return { ok: false, error: "Too many wrong PINs. Wait 15 minutes, or ask the organizer for a new pass." };
  if (res === "wrong") return { ok: false, error: "That PIN isn't right. Check it and try again." };
  await startSession(r.pass.id, r.pass.expiresAt);
  return { ok: true };
}

export type PassScan = { ok: true; outcome: ScanOutcome; name: string | null; ticketType: string | null; checkedInAt: string | null } | { ok: false; error: string };

const one = <T,>(v: T | T[] | null | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

async function runCheckIn(passId: string, code: string, method: "qr" | "manual" | "search"): Promise<PassScan> {
  const db = createAdminClient();
  const { data, error } = await db.rpc("pass_check_in", { p_pass_id: passId, p_code: code, p_method: method });
  if (error || !data) {
    console.error("[door-staff] check-in failed", error?.message);
    return { ok: false, error: "We couldn't check that ticket. Check your connection and try again." };
  }
  const r = data as { result: ScanOutcome; ticket_id: string | null; holder_name: string | null; checked_in_at: string | null };
  let ticketType: string | null = null;
  let name = r.holder_name;
  if (r.ticket_id) {
    const { data: t } = await db.from("tickets").select("holder_name, ticket_types(name), orders(buyer_name)").eq("id", r.ticket_id).maybeSingle();
    ticketType = one(t?.ticket_types as { name: string } | { name: string }[] | null)?.name ?? null;
    name = name || t?.holder_name || one(t?.orders as { buyer_name: string } | { buyer_name: string }[] | null)?.buyer_name || null;
  }
  return { ok: true, outcome: r.result, name: name ? shortName(name) : null, ticketType, checkedInAt: r.checked_in_at };
}

export async function scanWithPass(raw: { token: string; code: string; method: "qr" | "manual" }): Promise<PassScan> {
  const p = z.object({ token: z.string().min(20).max(80), code: z.string().trim().min(1).max(120), method: z.enum(["qr", "manual"]) }).safeParse(raw);
  if (!p.success) return { ok: false, error: "Enter or scan a ticket code." };
  const a = await requireUnlocked(p.data.token);
  if (!a.ok) return a;
  return runCheckIn(a.pass.id, p.data.code, p.data.method);
}

export type FindRow = { id: string; name: string; ticketType: string; checkedIn: boolean };

/** Find an attendee by name when a ticket won't scan. Needs 2+ letters; shows first name + last initial only. */
export async function findAttendee(raw: { token: string; query: string }): Promise<{ ok: true; rows: FindRow[] } | { ok: false; error: string }> {
  const p = z.object({ token: z.string().min(20).max(80), query: z.string().trim().min(2, "Type at least 2 letters.").max(60) }).safeParse(raw);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Type a name." };
  const a = await requireUnlocked(p.data.token);
  if (!a.ok) return a;
  const q = p.data.query.replace(/[%_,()\\]/g, " ").trim();
  if (q.length < 2) return { ok: true, rows: [] };
  const { data, error } = await createAdminClient()
    .from("tickets")
    .select("id, holder_name, status, ticket_types(name), orders(buyer_name)")
    .eq("event_id", a.pass.eventId)
    .in("status", ["valid", "used"])
    .or(`holder_name.ilike.%${q}%`)
    .order("holder_name")
    .limit(15);
  if (error) return { ok: false, error: "We couldn't search right now. Try again." };
  const rows = (data ?? []).map((t) => {
    const full = t.holder_name || one(t.orders as { buyer_name: string } | { buyer_name: string }[] | null)?.buyer_name || "Guest";
    return { id: t.id, name: shortName(full), ticketType: one(t.ticket_types as { name: string } | { name: string }[] | null)?.name ?? "Ticket", checkedIn: t.status === "used" };
  });
  return { ok: true, rows };
}

export async function checkInFound(raw: { token: string; ticketId: string }): Promise<PassScan> {
  const p = z.object({ token: z.string().min(20).max(80), ticketId: z.string().uuid() }).safeParse(raw);
  if (!p.success) return { ok: false, error: "That attendee wasn't found." };
  const a = await requireUnlocked(p.data.token);
  if (!a.ok) return a;
  const { data: t } = await createAdminClient().from("tickets").select("code").eq("id", p.data.ticketId).eq("event_id", a.pass.eventId).maybeSingle();
  if (!t) return { ok: false, error: "That attendee wasn't found." };
  return runCheckIn(a.pass.id, t.code, "search");
}

export async function scannerProgress(token: string): Promise<{ done: number; total: number } | null> {
  const a = await requireUnlocked(z.string().min(20).max(80).catch("").parse(token));
  if (!a.ok) return null;
  const db = createAdminClient();
  const [{ count: total }, { count: done }] = await Promise.all([
    db.from("tickets").select("id", { count: "exact", head: true }).eq("event_id", a.pass.eventId).in("status", ["valid", "used"]),
    db.from("tickets").select("id", { count: "exact", head: true }).eq("event_id", a.pass.eventId).eq("status", "used"),
  ]);
  return { done: done ?? 0, total: total ?? 0 };
}
