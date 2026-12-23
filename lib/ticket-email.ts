import "server-only";

import QRCode from "qrcode";

import { emailConfigured, sendEmail, type EmailAttachment } from "@/lib/email";
import { orderUrl } from "@/lib/order-token";
import { createAdminClient } from "@/lib/supabase/admin";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const one = <T,>(v: T | T[] | null | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

export type TicketEmailResult = { status: "sent" | "skipped" | "already_sent" | "failed" | "not_paid"; error?: string };

/**
 * Emails the buyer their tickets (one QR code per ticket). Safe to call from several places:
 * the first caller claims the send by stamping orders.tickets_emailed_at, so the Paystack redirect and the webhook can't both send.
 * `resend` skips that claim but is held back for 2 minutes after the last send.
 */
export async function sendOrderTicketsEmail(orderId: string, opts: { resend?: boolean } = {}): Promise<TicketEmailResult> {
  if (!emailConfigured()) {
    console.warn("[ticket-email] RESEND_API_KEY is not set, so no ticket email was sent");
    return { status: "skipped" };
  }
  const db = createAdminClient();

  const { data: order } = await db
    .from("orders")
    .select("id, reference, status, buyer_name, buyer_email, tickets_emailed_at, events(title, venue_name, city, format, starts_at, ends_at, timezone)")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) return { status: "failed", error: "Order not found" };
  if (!["paid", "partially_refunded"].includes(order.status)) return { status: "not_paid" };

  const last = order.tickets_emailed_at ? new Date(order.tickets_emailed_at).getTime() : 0;
  if (opts.resend) {
    if (Date.now() - last < 2 * 60_000) return { status: "already_sent" };
  } else {
    // Claim the send. Only one caller gets a row back.
    const { data: claimed } = await db.from("orders").update({ tickets_emailed_at: new Date().toISOString() }).eq("id", order.id).is("tickets_emailed_at", null).select("id");
    if (!claimed?.length) return { status: "already_sent" };
  }

  const release = async () => {
    if (!opts.resend) await db.from("orders").update({ tickets_emailed_at: null }).eq("id", order.id);
  };

  const ev = one(order.events as unknown as { title: string; venue_name: string | null; city: string | null; format: string; starts_at: string; ends_at: string | null; timezone: string } | null);
  const { data: tickets } = await db.from("tickets").select("id, code, holder_name, ticket_types(name)").eq("order_id", order.id).order("created_at");
  if (!ev || !tickets?.length) {
    await release();
    return { status: "failed", error: "No tickets to send" };
  }

  const zone = (() => { try { new Intl.DateTimeFormat("en", { timeZone: ev.timezone }); return ev.timezone; } catch { return "Africa/Lagos"; } })();
  const when = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: zone }).format(new Date(ev.starts_at));
  const place = ev.format === "online" ? "Online event" : [ev.venue_name, ev.city].filter(Boolean).join(", ") || "Venue to be announced";
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const link = site + orderUrl(order.reference);
  const first = order.buyer_name.split(" ")[0];

  const attachments: EmailAttachment[] = [];
  const cards: string[] = [];
  const lines: string[] = [];
  for (let i = 0; i < tickets.length; i++) {
    const t = tickets[i];
    const type = one(t.ticket_types as unknown as { name: string } | { name: string }[] | null)?.name ?? "Ticket";
    const cid = `ticket-${i + 1}-qr`;
    attachments.push({ filename: `ticket-${i + 1}.png`, content: await QRCode.toBuffer(t.code, { width: 360, margin: 2, type: "png", color: { dark: "#14122B", light: "#FFFFFF" } }), contentId: cid });
    cards.push(`<tr><td style="padding:0 0 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #E4DAF6;border-radius:16px;background:#ffffff"><tr>
<td width="190" align="center" style="padding:20px"><img src="cid:${cid}" width="150" height="150" alt="QR code for ticket ${i + 1}" style="display:block;border:0"></td>
<td style="padding:20px 20px 20px 0;font-family:Arial,Helvetica,sans-serif;color:#14122B">
<div style="font-size:12px;font-weight:700;letter-spacing:.06em;color:#6A12B8;text-transform:uppercase">Ticket ${i + 1} of ${tickets.length}</div>
<div style="font-size:20px;font-weight:800;margin-top:4px">${esc(type)}</div>
<div style="font-size:15px;color:#3A3852;margin-top:2px">${esc(t.holder_name || order.buyer_name)}</div>
<div style="font-family:Courier New,monospace;font-size:12px;color:#5B5B70;margin-top:10px;word-break:break-all">${esc(t.code)}</div>
</td></tr></table></td></tr>`);
    lines.push(`Ticket ${i + 1} of ${tickets.length}: ${type} - ${t.holder_name || order.buyer_name} - code ${t.code}`);
  }

  const html = `<!doctype html><html><body style="margin:0;background:#F4EEFF"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4EEFF"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;font-family:Arial,Helvetica,sans-serif">
<tr><td style="padding:0 0 18px;font-size:26px;font-weight:800;color:#4B0F93">Convena</td></tr>
<tr><td style="background:#ffffff;border-radius:20px;padding:28px;border:1px solid #E4DAF6">
<div style="font-size:24px;font-weight:800;color:#2A0A57">You&rsquo;re going, ${esc(first)}!</div>
<p style="font-size:15px;line-height:1.5;color:#3A3852;margin:10px 0 18px">Your ${tickets.length === 1 ? "ticket for" : `${tickets.length} tickets for`} <b>${esc(ev.title)}</b> ${tickets.length === 1 ? "is" : "are"} below. Show the QR code at the entrance, on your phone or printed.</p>
<div style="font-size:15px;line-height:1.7;color:#14122B"><b>When:</b> ${esc(when)}<br><b>Where:</b> ${esc(place)}</div>
<p style="margin:22px 0 0"><a href="${esc(link)}" style="display:inline-block;background:#4B0F93;color:#ffffff;text-decoration:none;font-weight:700;padding:13px 22px;border-radius:12px">View my tickets online</a></p>
</td></tr>
<tr><td style="height:18px"></td></tr>
${cards.join("\n")}
<tr><td style="padding:8px 4px 0;font-size:12px;line-height:1.5;color:#5B5B70">Order ${esc(order.reference)}. Each QR code works once, so don&rsquo;t share your tickets publicly. If the QR code doesn&rsquo;t show in your email app, open the link above.</td></tr>
</table></td></tr></table></body></html>`;
  const text = `You're going, ${first}!\n\n${ev.title}\nWhen: ${when}\nWhere: ${place}\n\n${lines.join("\n")}\n\nView your tickets online: ${link}\nOrder ${order.reference}`;

  const sent = await sendEmail({ to: order.buyer_email, subject: `Your tickets for ${ev.title}`, html, text, attachments });
  if (!sent.ok) {
    console.error("[ticket-email] send failed", sent.error);
    await release();
    return { status: "failed", error: sent.error };
  }
  if (opts.resend) await db.from("orders").update({ tickets_emailed_at: new Date().toISOString() }).eq("id", order.id);
  return { status: "sent" };
}
