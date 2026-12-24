import "server-only";
import { timingSafeEqual } from "node:crypto";

import { sendOrderTicketsEmail } from "@/lib/ticket-email";
import { createAdminClient } from "@/lib/supabase/admin";

const API = process.env.FLUTTERWAVE_API_URL || "https://api.flutterwave.com/v3";

export function paymentsConfigured() {
  return !!process.env.FLUTTERWAVE_SECRET_KEY;
}

type Envelope<T> = { status?: string; message?: string; data?: T };

async function call<T>(path: string, init?: RequestInit): Promise<{ ok: boolean; data?: T; message?: string }> {
  const key = process.env.FLUTTERWAVE_SECRET_KEY;
  if (!key) return { ok: false, message: "Online payments aren't switched on yet." };
  try {
    const res = await fetch(`${API}${path}`, {
      ...init,
      cache: "no-store",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
    const json = (await res.json().catch(() => null)) as Envelope<T> | null;
    if (!res.ok || json?.status !== "success") return { ok: false, message: json?.message ?? `Flutterwave answered ${res.status}` };
    return { ok: true, data: json.data };
  } catch (e) {
    console.error("[flutterwave] request failed", e);
    return { ok: false, message: "We couldn't reach Flutterwave. Try again in a moment." };
  }
}

export type PaymentChannel = "card" | "bank_transfer" | "ussd";

// Flutterwave's names for the payment_options field.
const OPTION: Record<PaymentChannel, string> = { card: "card", bank_transfer: "banktransfer", ussd: "ussd" };

/** Starts a hosted checkout. Flutterwave amounts are in naira, not kobo. */
export function initializePayment(input: {
  reference: string;
  amountKobo: number;
  email: string;
  name: string;
  phone: string | null;
  redirectUrl: string;
  channel: PaymentChannel;
  title: string;
  meta: Record<string, unknown>;
}) {
  return call<{ link: string }>("/payments", {
    method: "POST",
    body: JSON.stringify({
      tx_ref: input.reference,
      amount: input.amountKobo / 100,
      currency: "NGN",
      redirect_url: input.redirectUrl,
      payment_options: OPTION[input.channel],
      customer: { email: input.email, name: input.name, ...(input.phone ? { phonenumber: input.phone } : {}) },
      customizations: { title: input.title.slice(0, 60), description: "Event tickets" },
      meta: input.meta,
    }),
  });
}

type Verified = { id: number; status: string; amount: number; currency: string; tx_ref: string };

export function verifyPayment(reference: string) {
  return call<Verified>(`/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`);
}

/**
 * Flutterwave doesn't sign webhooks. It sends back the "secret hash" you typed into the dashboard, in the verif-hash header.
 * That is why settleOrder never trusts the body and always re-checks the payment with Flutterwave.
 */
export function validWebhookHash(header: string | null) {
  const secret = process.env.FLUTTERWAVE_WEBHOOK_HASH;
  if (!secret || !header) return false;
  const a = Buffer.from(secret);
  const b = Buffer.from(header);
  return a.length === b.length && timingSafeEqual(a, b);
}

export type SettleResult = { status: "paid" | "pending" | "failed" | "missing" };

/**
 * Checks an order with Flutterwave and, if the money really arrived (right amount, naira), issues the tickets.
 * Safe to call any number of times: mark_order_paid ignores an order that is already paid.
 */
export async function settleOrder(reference: string): Promise<SettleResult> {
  const db = createAdminClient();
  const { data: order } = await db.from("orders").select("id, status, total_kobo").eq("reference", reference).maybeSingle();
  if (!order) return { status: "missing" };
  if (["paid", "partially_refunded", "refunded"].includes(order.status)) return { status: "paid" };
  if (order.status === "cancelled" || order.status === "failed") return { status: "failed" };

  const v = await verifyPayment(reference);
  // "No transaction was found" comes back as an error until the buyer has tried to pay: treat it as still waiting.
  if (!v.ok || !v.data) return { status: "pending" };
  const status = String(v.data.status).toLowerCase();
  if (status === "successful" || status === "completed") {
    const paidKobo = Math.round(Number(v.data.amount) * 100);
    if (paidKobo !== Number(order.total_kobo) || v.data.currency !== "NGN" || v.data.tx_ref !== reference) {
      console.error("[flutterwave] amount mismatch", { reference, paid: v.data.amount, expectedKobo: order.total_kobo });
      await db.from("orders").update({ status: "failed" }).eq("id", order.id).eq("status", "pending");
      return { status: "failed" };
    }
    const { error } = await db.rpc("mark_order_paid", { p_order_id: order.id, p_gateway: "flutterwave", p_gateway_reference: String(v.data.id ?? reference) });
    if (error) {
      console.error("[flutterwave] mark_order_paid failed", error.message);
      return { status: "pending" };
    }
    // Whoever settles first claims the email, so the redirect and the webhook can't both send it.
    await sendOrderTicketsEmail(order.id);
    return { status: "paid" };
  }
  if (status === "failed" || status === "cancelled") {
    await db.from("orders").update({ status: "failed" }).eq("id", order.id).eq("status", "pending");
    return { status: "failed" };
  }
  return { status: "pending" }; // pending (bank transfer and USSD can take a few minutes)
}
