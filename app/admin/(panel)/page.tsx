import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminPayouts } from "@/components/admin/admin-payouts";
import { getAdminPayouts } from "@/lib/admin-queries";

export const metadata: Metadata = { title: "Payouts | Convena admin" };

async function PayoutsContent({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const [{ q }, { payouts, today, pendingBanks, feeRate }] = await Promise.all([searchParams, getAdminPayouts()]);
  const initialQuery = (typeof q === "string" ? q : "").slice(0, 100);
  // `key` resets the list when the top-bar search sends a new query.
  return <AdminPayouts key={initialQuery} initialQuery={initialQuery} payouts={payouts} today={today} pendingBanks={pendingBanks} feeRate={feeRate} />;
}

export default function AdminPayoutsPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  return (
    <Suspense fallback={null}>
      <PayoutsContent searchParams={searchParams} />
    </Suspense>
  );
}
