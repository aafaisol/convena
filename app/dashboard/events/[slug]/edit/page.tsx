import type { Metadata } from "next";
import { Suspense } from "react";

import { EditEventForm } from "@/components/dashboard/edit-event-form";
import { getEventForEdit } from "@/lib/event-edit";

export const metadata: Metadata = { title: "Edit Event | Convena", robots: { index: false } };

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getEventForEdit(slug);
  return <EditEventForm event={event} />;
}

export default function EditEventPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto h-[40rem] max-w-[96rem] animate-pulse rounded-2xl bg-[#F1EAFE]/60" aria-busy="true" />}>
      <Content params={params} />
    </Suspense>
  );
}
