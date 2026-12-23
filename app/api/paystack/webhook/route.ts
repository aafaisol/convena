import { NextResponse, type NextRequest } from "next/server";

import { settleOrder, validWebhookSignature } from "@/lib/paystack";

/** Paystack calls this when a payment succeeds, even if the buyer closed the tab. Set it in Paystack > Settings > API Keys & Webhooks. */
export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (!validWebhookSignature(raw, request.headers.get("x-paystack-signature"))) return NextResponse.json({ ok: false }, { status: 401 });
  let event: { event?: string; data?: { reference?: string } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const reference = event.data?.reference;
  if (event.event === "charge.success" && reference && /^CVN-[A-Z0-9]{6,20}$/.test(reference)) {
    // Never trust the body: settleOrder asks Paystack for the real status and amount.
    await settleOrder(reference);
  }
  return NextResponse.json({ ok: true });
}
