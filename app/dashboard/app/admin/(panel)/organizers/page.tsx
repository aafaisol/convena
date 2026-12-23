import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminOrganizers } from "@/components/admin/admin-organizers";
import { getAdminOrganizers } from "@/lib/admin-queries";

export const metadata: Metadata = { title: "Organizers | Convena admin" };

async function OrganizersContent({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const [{ q }, { organizers, today }] = await Promise.all([searchParams, getAdminOrganizers()]);
  const initialQuery = (typeof q === "string" ? q : "").slice(0, 100);
  // `key` resets the list when the top-bar search sends a new query.
  return <AdminOrganizers key={initialQuery} initialQuery={initialQuery} organizers={organizers} today={today} />;
}

export default function AdminOrganizersPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  return (
    <Suspense fallback={null}>
      <OrganizersContent searchParams={searchParams} />
    </Suspense>
  );
}
