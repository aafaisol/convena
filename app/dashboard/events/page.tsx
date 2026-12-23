import { Suspense } from "react";
import type { Metadata } from "next";

import { DashboardDataProvider } from "@/components/dashboard/dashboard-data";
import { EventStats } from "@/components/dashboard/event-stats";
import { ShareEvent } from "@/components/share-event";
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

type Search = Promise<{ created?: string | string[]; share?: string | string[] }>;

async function Content({ searchParams }: { searchParams: Search }) {
  const [data, { created, share }] = await Promise.all([getDashboardData(), searchParams]);
  const shareSlug = Array.isArray(share) ? share[0] : share;
  const shared = shareSlug ? data.events.find((e) => e.slug === shareSlug) : undefined;
  const notice = NOTICES[Array.isArray(created) ? created[0] : (created ?? "")];
  return (
    <DashboardDataProvider data={data}>
      <div className="mx-auto max-w-[96rem] space-y-6">
        {notice && (
          <p role="status" className="rounded-xl border border-[#D3F2E2] bg-[#E4F7EE] px-4 py-3 text-sm font-semibold text-[#0B7A3B]">
            {notice}
          </p>
        )}
        {shared && (
          <section aria-labelledby="share-new" className="rounded-2xl border border-[#E4DAF6] bg-white p-5 sm:p-6">
            <h2 id="share-new" className="text-lg font-extrabold text-[#14122B]">
              Share your event
            </h2>
            <p className="mt-1 mb-4 text-sm text-[#5B5B70]">
              {created === "review" ? "Send this link to your audience. It opens for them once Convena approves your event." : "Send this link to your audience so they can get their tickets."}
            </p>
            <ShareEvent slug={shared.slug} title={shared.title} />
          </section>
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
