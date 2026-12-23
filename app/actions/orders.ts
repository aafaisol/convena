"use server";

import { validOrderToken } from "@/lib/order-token";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendOrderTicketsEmail } from "@/lib/ticket-email";

export type ResendResult = { ok: true } | { ok: false; error: string };

/** "Email my tickets again" on the tickets page. The signed link is the proof that this is the buyer. */
export async function resendTickets(reference: string, token: string): Promise<ResendResult> {
  if (!validOrderToken(reference, token)) return { ok: false, error: "This link isn't valid." };
  const { data: order } = await createAdminClient().from("orders").select("id").eq("reference", reference).maybeSingle();
  if (!order) return { ok: false, error: "We couldn't find this order." };
  const r = await sendOrderTicketsEmail(order.id, { resend: true });
  if (r.status === "sent") return { ok: true };
  if (r.status === "already_sent") return { ok: false, error: "We just emailed them. Give it a couple of minutes, then check your spam folder." };
  if (r.status === "skipped") return { ok: false, error: "Email isn't switched on yet." };
  return { ok: false, error: "We couldn't send the email. Please try again." };
}
