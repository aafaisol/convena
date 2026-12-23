import { Suspense } from "react";
import type { Metadata } from "next";

import { CreateTicketForm } from "@/components/dashboard/create-ticket-form";
import { DashboardDataProvider } from "@/components/dashboard/dashboard-data";
import { getDashboardData } from "@/lib/dashboard-queries";
import { getTicketForEdit } from "@/lib/ticket-edit";

export const metadata: Metadata = {
  title: "Edit Ticket Type | Convena",
  robots: { index: false },
};

async function Form({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [ticket, data] = await Promise.all([getTicketForEdit(id), getDashboardData()]);
  return (
    <DashboardDataProvider data={data}>
      <CreateTicketForm
        key={ticket.id}
        initialSlug={ticket.slug}
        edit={{ id: ticket.id, status: ticket.status, sold: ticket.sold, hasAccessCode: ticket.hasAccessCode, initialValues: ticket.values, window: ticket.window, takenNames: ticket.takenNames }}
      />
    </DashboardDataProvider>
  );
}

export default function EditTicketTypePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-[96rem] animate-pulse rounded-2xl bg-white" aria-label="Loading" />}>
      <Form params={params} />
    </Suspense>
  );
}
