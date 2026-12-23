import { Suspense } from "react";
import type { Metadata } from "next";

import { DashboardDataProvider } from "@/components/dashboard/dashboard-data";
import { EventStats } from "@/components/dashboard/event-stats";
import { EventsList } from "@/components/dashboard/events-list";
import { getDashboardData } from "@/lib/dashboard-queries";

export const metadata: Metadata = {
  title: "Events | Convena",
  robots: { index: false },
};

const NOTICES: Record<string, string> = {
  published: "Your event is published.",
  review: "Your event was submitted and is waiting for review. It goes live once Convena approves it.",
  draft: "Your draft has been saved.",
};

type Search = Promise<{ created?: string | string[] }>;

async function Content({ searchParams }: { searchParams: Search }) {
  const [data, { created }] = await Promise.all([getDashboardData(), searchParams]);
  const notice = NOTICES[Array.isArray(created) ? created[0] : (created ?? "")];
  return (
    <DashboardDataProvider data={data}>
      <div className="mx-auto max-w-[96rem] space-y-6">
        {notice && (
          <p role="status" className="rounded-xl border border-[#D3F2E2] bg-[#E4F7EE] px-4 py-3 text-sm font-semibold text-[#0B7A3B]">
            {notice}
          </p>
        )}
        <EventStats />
        <EventsList />
      </div>
    </DashboardDataProvider>
  );
}

export default function EventsPage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-[96rem] animate-pulse rounded-2xl bg-[#F1EAFE]/60" aria-busy="true" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
