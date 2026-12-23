import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Plus } from "lucide-react";

import { CreateTicketForm } from "@/components/dashboard/create-ticket-form";
import { DashboardDataProvider } from "@/components/dashboard/dashboard-data";
import { getDashboardData } from "@/lib/dashboard-queries";

export const metadata: Metadata = {
  title: "Create Ticket Type | Convena",
  robots: { index: false },
};

async function Form({ searchParams }: { searchParams: Promise<{ event?: string | string[] }> }) {
  const [data, { event }] = await Promise.all([getDashboardData(), searchParams]);
  const wanted = Array.isArray(event) ? event[0] : event;

  if (data.ticketEvents.length === 0) {
    return (
      <div className="mx-auto max-w-[96rem]">
        <section aria-label="Create ticket type" className="rounded-2xl border border-dashed border-[#D9CCF2] bg-white px-6 py-16 text-center">
          <span aria-hidden className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#F1EAFE] text-[#6D28F2]">
            <CalendarDays className="size-7" />
          </span>
          <h2 className="mt-5 text-xl font-extrabold text-[#14122B]">Create an event first</h2>
          <p className="mx-auto mt-2 max-w-md text-[#5B5B70]">Ticket types belong to an event, and you don&rsquo;t have one yet.</p>
          <Link href="/dashboard/events/new" className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] px-5 font-bold text-white outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2">
            <Plus className="size-5" aria-hidden /> Create Event
          </Link>
        </section>
      </div>
    );
  }

  const slug = data.ticketEvents.some((t) => t.slug === wanted) ? wanted! : data.ticketEvents[0].slug;
  return (
    <DashboardDataProvider data={data}>
      <CreateTicketForm initialSlug={slug} />
    </DashboardDataProvider>
  );
}

export default function CreateTicketTypePage({ searchParams }: { searchParams: Promise<{ event?: string | string[] }> }) {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-[96rem] animate-pulse rounded-2xl bg-white" aria-label="Loading" />}>
      <Form searchParams={searchParams} />
    </Suspense>
  );
}
