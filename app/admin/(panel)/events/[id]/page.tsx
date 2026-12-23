import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AdminEventDetail } from "@/components/admin/admin-event-detail";
import { getAdminEventDetail } from "@/lib/admin-queries";

export const metadata: Metadata = { title: "Event details | Convena admin" };

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = await getAdminEventDetail(decodeURIComponent(id));
  if (!event) notFound();
  return <AdminEventDetail event={event} />;
}

export default function AdminEventPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={null}>
      <Content params={params} />
    </Suspense>
  );
}
