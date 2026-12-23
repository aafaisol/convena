import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminTickets } from "@/components/admin/admin-tickets";
import { getAdminTickets } from "@/lib/admin-queries";

export const metadata: Metadata = { title: "Tickets | Convena admin" };

async function TicketsContent({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const [{ q }, data] = await Promise.all([searchParams, getAdminTickets()]);
  const initialQuery = (typeof q === "string" ? q : "").slice(0, 100);
  // `key` resets the list when the top-bar search sends a new query.
  return <AdminTickets key={initialQuery} initialQuery={initialQuery} data={data} />;
}

export default function AdminTicketsPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  return (
    <Suspense fallback={null}>
      <TicketsContent searchParams={searchParams} />
    </Suspense>
  );
}
