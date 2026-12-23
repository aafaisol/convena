import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminCheckins } from "@/components/admin/admin-checkins";
import { getAdminCheckins } from "@/lib/admin-queries";

export const metadata: Metadata = { title: "Check-ins | Convena admin" };

async function CheckinsContent({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const [{ q }, data] = await Promise.all([searchParams, getAdminCheckins()]);
  const initialQuery = (typeof q === "string" ? q : "").slice(0, 100);
  // `key` resets the list when the top-bar search sends a new query.
  return <AdminCheckins key={initialQuery} initialQuery={initialQuery} data={data} />;
}

export default function AdminCheckinsPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  return (
    <Suspense fallback={null}>
      <CheckinsContent searchParams={searchParams} />
    </Suspense>
  );
}
