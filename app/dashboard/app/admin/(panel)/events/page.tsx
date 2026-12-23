import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminEvents } from "@/components/admin/admin-events";
import { getAdminEvents } from "@/lib/admin-queries";

export const metadata: Metadata = { title: "Events | Convena admin" };

async function EventsContent({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const [{ q }, { events, today }] = await Promise.all([searchParams, getAdminEvents()]);
  const initialQuery = (typeof q === "string" ? q : "").slice(0, 100);
  // `key` resets the list when the top-bar search sends a new query.
  return <AdminEvents key={initialQuery} initialQuery={initialQuery} events={events} today={today} />;
}

export default function AdminEventsPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  return (
    <Suspense fallback={null}>
      <EventsContent searchParams={searchParams} />
    </Suspense>
  );
}
