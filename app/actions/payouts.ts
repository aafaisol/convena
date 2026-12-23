"use server";

import { createClient } from "@/lib/supabase/server";
import { payoutSchema } from "@/lib/validation/payout";

export type PayoutRequestResult =
  | { ok: true; reference: string }
  | { ok: false; message: string };

/**
 * Withdraws everything an ended event has earned (paid orders, minus Convena's fee) to a verified bank account.
 * The amount, the fee and every rule (event ended, account verified, minimum, nothing already paid out) are
 * decided inside the database by request_payout(), so nothing the browser sends can change them.
 */
export async function requestPayout(input: unknown): Promise<PayoutRequestResult> {
  const parsed = payoutSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Choose an event and a bank account." };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: "Your session has expired. Sign in again." };

  // RLS only lets organizers see their own events, so this also proves the event is theirs.
  const { data: event } = await supabase.from("events").select("id").eq("slug", parsed.data.eventSlug).maybeSingle();
  if (!event) return { ok: false, message: "We couldn't find that event." };

  const { data: payoutId, error } = await supabase.rpc("request_payout", { p_event_id: event.id, p_bank_account_id: parsed.data.accountId });
  if (error) {
    // The function's own messages are written for people ("The minimum payout is ₦1000"); anything else stays generic.
    const known = /payout|bank account|ended|nothing|not found|organizers/i.test(error.message);
    if (!known) console.error("request_payout failed:", error.message);
    return { ok: false, message: known ? error.message : "We couldn't request this payout. Try again in a moment." };
  }

  const { data: row } = await supabase.from("payouts").select("reference").eq("id", payoutId as string).maybeSingle();
  return { ok: true, reference: row?.reference ?? "" };
}
