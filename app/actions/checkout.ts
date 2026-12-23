"use server";

import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { loadCheckoutEvent, commissionRate } from "@/lib/checkout";
import { normalisePhone } from "@/lib/phone";
import { orderUrl } from "@/lib/order-token";
import { initializeTransaction, type PaystackChannel } from "@/lib/paystack";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendOrderTicketsEmail } from "@/lib/ticket-email";

const input = z.object({
  slug: z.string().min(1).max(120),
  ticketTypeId: z.string().uuid(),
  quantity: z.number().int().min(1).max(50),
  name: z.string().trim().min(2, "Enter the ticket holder's full name").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(254),
  phone: z.string().trim().max(20),
  method: z.enum(["card", "bank_transfer", "ussd"]),
});

export type CheckoutResult = { ok: true; redirect: string } | { ok: false; error: string; field?: "name" | "email" | "phone" };

export async function startCheckout(raw: unknown): Promise<CheckoutResult> {
  const parsed = input.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue?.message ?? "Check your details and try again.", field: issue?.path[0] as "name" | "email" | undefined };
  }
  const v = parsed.data;
  const phone = normalisePhone(v.phone);
  if (!phone) return { ok: false, error: "Enter a valid Nigerian phone number", field: "phone" };

  const event = await loadCheckoutEvent(v.slug);
  if (!event || event.closed) return { ok: false, error: event?.closed ?? "This event isn't on sale." };
  const ticket = event.tickets.find((t) => t.id === v.ticketTypeId);
  if (!ticket) return { ok: false, error: "That ticket isn't available. Pick another one." };
  if (ticket.blocked) return { ok: false, error: `${ticket.name}: ${ticket.blocked.toLowerCase()}.` };
  if (v.quantity < ticket.min || v.quantity > ticket.max) return { ok: false, error: `You can buy ${ticket.min} to ${ticket.max} of this ticket.` };

  const free = ticket.price === 0;
  if (!free) {
    if (!event.paystackReady) return { ok: false, error: "Online payments aren't switched on yet. Please try again later." };
    if (!event.methods[v.method]) return { ok: false, error: "That payment method isn't available. Choose another one." };
  }

  const db = createAdminClient();
  const { data: ev } = await db.from("events").select("id").eq("slug", v.slug).maybeSingle();
  if (!ev) return { ok: false, error: "This event isn't on sale." };

  const user = await getSessionUser();
  const rate = await commissionRate(ev.id, Math.round(ticket.price * 100) * v.quantity, v.quantity);
  const { data: rows, error } = await db.rpc("create_order", {
    p_event_id: ev.id,
    p_items: [{ ticket_type_id: v.ticketTypeId, quantity: v.quantity }],
    p_buyer_name: v.name,
    p_buyer_email: v.email,
    p_buyer_phone: phone,
    p_buyer_id: user?.id ?? null,
    p_fee_rate: rate,
    p_hold_minutes: 30,
  });
  const order = Array.isArray(rows) ? rows[0] : rows;
  if (error || !order) {
    console.error("[checkout] create_order failed", error?.message);
    // The database messages are written for buyers ("Not enough General tickets left").
    return { ok: false, error: error?.message && !/violates|constraint|function|syntax/i.test(error.message) ? error.message : "We couldn't start your order. Please try again." };
  }

  if (Number(order.total_kobo) === 0) {
    const { error: paidErr } = await db.rpc("mark_order_paid", { p_order_id: order.order_id, p_gateway: "free", p_gateway_reference: order.reference });
    if (paidErr) {
      console.error("[checkout] free order failed", paidErr.message);
      return { ok: false, error: "We couldn't issue your ticket. Please try again." };
    }
    await sendOrderTicketsEmail(order.order_id);
    return { ok: true, redirect: orderUrl(order.reference) };
  }

  const site = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const init = await initializeTransaction({
    reference: order.reference,
    amountKobo: Number(order.total_kobo),
    email: v.email,
    callbackUrl: `${site}/checkout/verify`,
    channels: [v.method as PaystackChannel],
    metadata: { event: event.title, ticket: ticket.name, quantity: v.quantity, buyer: v.name, phone },
  });
  if (!init.ok || !init.data?.authorization_url) {
    await db.from("orders").update({ status: "failed" }).eq("id", order.order_id).eq("status", "pending");
    return { ok: false, error: init.message ?? "We couldn't open the payment page. Please try again." };
  }
  return { ok: true, redirect: init.data.authorization_url };
}
