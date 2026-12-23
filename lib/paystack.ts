import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

import { sendOrderTicketsEmail } from "@/lib/ticket-email";
import { createAdminClient } from "@/lib/supabase/admin";

const API = process.env.PAYSTACK_API_URL || "https://api.paystack.co";

export function paystackConfigured() {
  return !!process.env.PAYSTACK_SECRET_KEY;
}

async function call<T>(path: string, init?: RequestInit): Promise<{ ok: boolean; data?: T; message?: string }> {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) return { ok: false, message: "Online payments aren't switched on yet." };
  try {
    const res = await fetch(`${API}${path}`, {
      ...init,
      cache: "no-store",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
    const json = (await res.json().catch(() => null)) as { status?: boolean; message?: string; data?: T } | null;
    if (!res.ok || !json?.status) return { ok: false, message: json?.message ?? `Paystack answered ${res.status}` };
    return { ok: true, data: json.data };
  } catch (e) {
    console.error("[paystack] request failed", e);
    return { ok: false, message: "We couldn't reach Paystack. Try again in a moment." };
  }
}

export type PaystackChannel = "card" | "bank_transfer" | "ussd";

export function initializeTransaction(input: { reference: string; amountKobo: number; email: string; callbackUrl: string; channels: PaystackChannel[]; metadata: Record<string, unknown> }) {
  return call<{ authorization_url: string; reference: string }>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      reference: input.reference,
      amount: input.amountKobo,
      email: input.email,
      currency: "NGN",
      callback_url: input.callbackUrl,
      channels: input.channels,
      metadata: input.metadata,
    }),
  });
}

export function verifyTransaction(reference: string) {
  return call<{ status: string; amount: number; currency: string; reference: string }>(`/transaction/verify/${encodeURIComponent(reference)}`);
}

/** Paystack signs the raw webhook body with your secret key (HMAC SHA-512) and sends it in x-paystack-signature. */
export function validWebhookSignature(rawBody: string, signature: string | null) {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key || !signature) return false;
  const expected = Buffer.from(createHmac("sha512", key).update(rawBody).digest("hex"));
  const got = Buffer.from(signature);
  return expected.length === got.length && timingSafeEqual(expected, got);
}

export type SettleResult = { status: "paid" | "pending" | "failed" | "missing" };

/**
 * Checks an order with Paystack and, if the money really arrived (right amount, naira), issues the tickets.
 * Safe to call any number of times: mark_order_paid ignores an order that is already paid.
 */
export async function settleOrder(reference: string): Promise<SettleResult> {
  const db = createAdminClient();
  const { data: order } = await db.from("orders").select("id, status, total_kobo, gateway").eq("reference", reference).maybeSingle();
  if (!order) return { status: "missing" };
  if (["paid", "partially_refunded", "refunded"].includes(order.status)) return { status: "paid" };
  if (order.status === "cancelled" || order.status === "failed") return { status: "failed" };

  const v = await verifyTransaction(reference);
  if (!v.ok || !v.data) return { status: "pending" };
  if (v.data.status === "success") {
    if (Number(v.data.amount) !== Number(order.total_kobo) || v.data.currency !== "NGN") {
      console.error("[paystack] amount mismatch", { reference, paid: v.data.amount, expected: order.total_kobo });
      await db.from("orders").update({ status: "failed" }).eq("id", order.id).eq("status", "pending");
      return { status: "failed" };
    }
    const { error } = await db.rpc("mark_order_paid", { p_order_id: order.id, p_gateway: "paystack", p_gateway_reference: reference });
    if (error) {
      console.error("[paystack] mark_order_paid failed", error.message);
      return { status: "pending" };
    }
    // Whoever settles first claims the email, so the redirect and the webhook can't both send it.
    await sendOrderTicketsEmail(order.id);
    return { status: "paid" };
  }
  if (v.data.status === "failed" || v.data.status === "reversed") {
    await db.from("orders").update({ status: "failed" }).eq("id", order.id).eq("status", "pending");
    return { status: "failed" };
  }
  return { status: "pending" }; // abandoned / ongoing / pending (bank transfer and USSD can take a few minutes)
}
