import { NextResponse, type NextRequest } from "next/server";

import { getSessionUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

/** CSV cells that start with = + - @ would run as formulas in Excel, so they are prefixed with a quote. */
const cell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(await getSessionUser())) return new NextResponse("Please log in.", { status: 401 });
  const supabase = await createClient();
  const { data: ev } = await supabase.from("events").select("id, title").eq("slug", slug).maybeSingle();
  if (!ev) return new NextResponse("Not found", { status: 404 });
  const { data: mine } = await supabase.rpc("can_manage_event", { p_event_id: ev.id });
  if (!mine) return new NextResponse("Not found", { status: 404 });

  const { data: tickets } = await supabase
    .from("tickets")
    .select("code, holder_name, holder_email, status, checked_in_at, created_at, ticket_types(name), orders(reference, buyer_name, buyer_email, buyer_phone)")
    .eq("event_id", ev.id)
    .in("status", ["valid", "used"])
    .order("created_at", { ascending: true })
    .limit(20000);

  const one = <T,>(v: T | T[] | null | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;
  const when = (iso: string | null) => (iso ? new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" }).format(new Date(iso)) : "");
  const lines = [["Ticket code", "Name", "Email", "Phone", "Ticket type", "Order", "Status", "Checked in at"]];
  for (const t of tickets ?? []) {
    const o = one(t.orders as { reference: string; buyer_name: string; buyer_email: string; buyer_phone: string | null } | { reference: string; buyer_name: string; buyer_email: string; buyer_phone: string | null }[] | null);
    const type = one(t.ticket_types as { name: string } | { name: string }[] | null);
    lines.push([t.code, t.holder_name || o?.buyer_name || "", t.holder_email || o?.buyer_email || "", o?.buyer_phone ?? "", type?.name ?? "", o?.reference ?? "", t.status === "used" ? "Checked in" : "Not checked in", when(t.checked_in_at)]);
  }
  const file = `attendees-${slug}.csv`.replace(/[^a-zA-Z0-9._-]/g, "_");
  // The leading BOM makes Excel read names with accents correctly.
  return new NextResponse("\uFEFF" + lines.map((r) => r.map(cell).join(",")).join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${file}"`, "Cache-Control": "no-store" },
  });
}
