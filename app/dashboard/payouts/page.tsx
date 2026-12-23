import type { Metadata } from "next";

import { Suspense } from "react";

import { DashboardDataProvider } from "@/components/dashboard/dashboard-data";
import { PayoutsView } from "@/components/dashboard/payouts-view";
import { getDashboardData } from "@/lib/dashboard-queries";

export const metadata: Metadata = {
  title: "Payouts | Convena",
  robots: { index: false },
};

async function Content() {
  const data = await getDashboardData();
  return (
    <DashboardDataProvider data={data}>
      <PayoutsView />
    </DashboardDataProvider>
  );
}

export default function PayoutsPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-[96rem] animate-pulse rounded-2xl bg-[#F1EAFE]/60" aria-busy="true" />}>
      <Content />
    </Suspense>
  );
}
