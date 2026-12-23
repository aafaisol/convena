import { NextResponse, type NextRequest } from "next/server";

import { orderUrl } from "@/lib/order-token";
import { settleOrder } from "@/lib/paystack";

/** Where Paystack sends the buyer after paying (or giving up). Confirms the payment, then shows the tickets page. */
export async function GET(request: NextRequest) {
  const reference = request.nextUrl.searchParams.get("reference") ?? request.nextUrl.searchParams.get("trxref") ?? "";
  if (!/^CVN-[A-Z0-9]{6,20}$/.test(reference)) return NextResponse.redirect(new URL("/events", request.url));
  await settleOrder(reference);
  return NextResponse.redirect(new URL(orderUrl(reference), request.url));
}
