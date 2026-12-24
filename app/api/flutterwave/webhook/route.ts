import { NextResponse, type NextRequest } from "next/server";

import { settleOrder, validWebhookHash } from "@/lib/flutterwave";

/** Flutterwave calls this when a payment completes, even if the buyer closed the tab. Set it in Flutterwave > Settings > Webhooks. */
export async function POST(request: NextRequest) {
  if (!validWebhookHash(request.headers.get("verif-hash"))) return NextResponse.json({ ok: false }, { status: 401 });
  let event: { event?: string; data?: { tx_ref?: string } };
  try {
    event = JSON.parse(await request.text());
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const reference = event.data?.tx_ref;
  if (event.event === "charge.completed" && reference && /^CVN-[A-Z0-9]{6,20}$/.test(reference)) {
    // Never trust the body: settleOrder asks Flutterwave for the real status and amount.
    await settleOrder(reference);
  }
  return NextResponse.json({ ok: true });
}
