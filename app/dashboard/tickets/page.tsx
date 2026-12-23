import { Suspense } from "react";
import type { Metadata } from "next";

import { DashboardDataProvider } from "@/components/dashboard/dashboard-data";
import { TicketsView } from "@/components/dashboard/tickets-view";
import { getDashboardData } from "@/lib/dashboard-queries";

export const metadata: Metadata = {
  title: "Tickets | Convena",
  robots: { index: false },
};

async function Content({ searchParams }: { searchParams: Promise<{ event?: string; section?: string }> }) {
  const [data, { event, section }] = await Promise.all([getDashboardData(), searchParams]);
  return (
    <DashboardDataProvider data={data}>
      <TicketsView initialSlug={event} initialSection={section} />
    </DashboardDataProvider>
  );
}

export default function TicketsPage({ searchParams }: { searchParams: Promise<{ event?: string; section?: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-[96rem] animate-pulse rounded-2xl bg-[#F1EAFE]/60" aria-busy="true" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
