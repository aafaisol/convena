import type { Metadata } from "next";
import { Suspense } from "react";

import { EventTicketsView } from "@/components/dashboard/event-tickets-view";
import { getEventTicketDetails } from "@/lib/event-tickets";

export const metadata: Metadata = { title: "Ticket Details | Convena", robots: { index: false } };

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getEventTicketDetails(slug);
  return <EventTicketsView data={data} />;
}

export default function EventTicketsPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto h-[40rem] max-w-[96rem] animate-pulse rounded-2xl bg-[#F1EAFE]/60" aria-busy="true" />}>
      <Content params={params} />
    </Suspense>
  );
}
