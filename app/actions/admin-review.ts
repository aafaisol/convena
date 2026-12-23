"use server";

import { updateTag } from "next/cache";

import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type ReviewResult = { ok: true } | { ok: false; message: string };

const FAIL: ReviewResult = { ok: false, message: "That didn't go through. Try again in a moment." };

/** Runs as the signed-in admin. Row-level security and the database guards decide what is actually allowed. */
async function admin() {
  const user = await requireAdmin();
  return { user, supabase: await createClient() };
}

async function audit(supabase: Awaited<ReturnType<typeof createClient>>, action: string, type: string, id: string, next: unknown) {
  // Best effort: a missing audit row never blocks the change itself.
  await supabase.rpc("log_audit", { p_action: action, p_entity_type: type, p_entity_id: id, p_new: next as never });
}

/* ---------- Events ---------- */

const EVENT_CHANGES = {
  approve: { from: ["pending_review"], to: "published" },
  "send-back": { from: ["pending_review"], to: "draft" },
} as const;

export async function reviewEvents(slugs: string[], change: keyof typeof EVENT_CHANGES): Promise<ReviewResult & { changed?: number }> {
  if (!Array.isArray(slugs) || slugs.length === 0 || slugs.length > 200 || !(change in EVENT_CHANGES)) return FAIL;
  const { supabase } = await admin();
  const rule = EVENT_CHANGES[change];
  const { data, error } = await supabase
    .from("events")
    .update({ status: rule.to })
    .in("slug", slugs.map(String))
    .in("status", [...rule.from])
    .select("slug");
  if (error) {
    console.error("[admin] reviewEvents failed:", error.message);
    return FAIL;
  }
  for (const e of data ?? []) await audit(supabase, `event.${change}`, "event", e.slug, { status: rule.to });
  if (data?.length) {
    updateTag("public-events");
    updateTag("public-stats");
  }
  return { ok: true, changed: data?.length ?? 0 };
}

/* ---------- Organizers ---------- */

export async function reviewOrganizers(ids: string[], change: "verify" | "suspend" | "reinstate"): Promise<ReviewResult & { changed?: number }> {
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 200 || !["verify", "suspend", "reinstate"].includes(change)) return FAIL;
  const { supabase } = await admin();
  const patch = change === "verify" ? { verified: true, status: "active" } : change === "suspend" ? { status: "suspended" } : { status: "active", verified: false };
  const { data, error } = await supabase.from("organizers").update(patch).in("id", ids.map(String)).select("id");
  if (error) {
    console.error("[admin] reviewOrganizers failed:", error.message);
    return FAIL;
  }
  for (const o of data ?? []) await audit(supabase, `organizer.${change}`, "organizer", o.id, patch);
  return { ok: true, changed: data?.length ?? 0 };
}

/* ---------- Users ---------- */

export async function setUserStatus(ids: string[], status: "active" | "suspended"): Promise<ReviewResult & { changed?: number }> {
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 200 || !["active", "suspended"].includes(status)) return FAIL;
  const { user, supabase } = await admin();
  if (status === "suspended" && ids.includes(user.id)) return { ok: false, message: "You can't suspend your own account." };
  const { data, error } = await supabase.from("profiles").update({ status }).in("id", ids.map(String)).select("id");
  if (error) {
    console.error("[admin] setUserStatus failed:", error.message);
    return FAIL;
  }
  for (const p of data ?? []) await audit(supabase, `user.${status}`, "user", p.id, { status });
  return { ok: true, changed: data?.length ?? 0 };
}

/* ---------- Payouts ---------- */

const PAYOUT_CHANGES = {
  approve: { from: ["pending"], patch: { status: "processing" } },
  paid: { from: ["processing"], patch: { status: "paid" } },
  reject: { from: ["pending"], patch: { status: "rejected" } },
} as const;

/** Money is sent outside Convena for now (bank transfer), so "paid" records that it was sent. Paystack transfers come later. */
export async function reviewPayouts(refs: string[], change: keyof typeof PAYOUT_CHANGES, reason?: string): Promise<ReviewResult & { changed?: number }> {
  if (!Array.isArray(refs) || refs.length === 0 || refs.length > 200 || !(change in PAYOUT_CHANGES)) return FAIL;
  const { user, supabase } = await admin();
  const rule = PAYOUT_CHANGES[change];
  const patch: Record<string, unknown> = { ...rule.patch };
  if (change === "approve") patch.approved_by = user.id;
  if (change === "paid") patch.paid_at = new Date().toISOString();
  if (change === "reject") patch.failure_reason = (reason ?? "").slice(0, 300) || "Rejected by Convena";
  const { data, error } = await supabase.from("payouts").update(patch).in("reference", refs.map(String)).in("status", [...rule.from]).select("reference");
  if (error) {
    console.error("[admin] reviewPayouts failed:", error.message);
    return FAIL;
  }
  for (const p of data ?? []) await audit(supabase, `payout.${change}`, "payout", p.reference, rule.patch);
  return { ok: true, changed: data?.length ?? 0 };
}

/* ---------- Bank accounts ---------- */

export async function reviewBankAccount(id: string, change: "verify" | "reject"): Promise<ReviewResult> {
  if (typeof id !== "string" || !["verify", "reject"].includes(change)) return FAIL;
  const { supabase } = await admin();
  const { data, error } = await supabase
    .from("organizer_bank_accounts")
    .update({ status: change === "verify" ? "verified" : "rejected" })
    .eq("id", id)
    .eq("status", "pending")
    .select("id");
  if (error) {
    console.error("[admin] reviewBankAccount failed:", error.message);
    return FAIL;
  }
  if (!data?.length) return { ok: false, message: "That account was already reviewed." };
  await audit(supabase, `bank-account.${change}`, "bank_account", id, { status: change });
  return { ok: true };
}

/* ---------- Ticket types ---------- */

export async function setTicketSales(typeIds: string[], change: "pause" | "resume"): Promise<ReviewResult & { changed?: number }> {
  if (!Array.isArray(typeIds) || typeIds.length === 0 || typeIds.length > 200 || !["pause", "resume"].includes(change)) return FAIL;
  const { supabase } = await admin();
  const to = change === "pause" ? "paused" : "active";
  const from = change === "pause" ? "active" : "paused";
  const { data, error } = await supabase.from("ticket_types").update({ status: to }).in("id", typeIds.map(String)).eq("status", from).select("id");
  if (error) {
    console.error("[admin] setTicketSales failed:", error.message);
    return FAIL;
  }
  for (const t of data ?? []) await audit(supabase, `ticket_type.${change}`, "ticket_type", t.id, { status: to });
  return { ok: true, changed: data?.length ?? 0 };
}
