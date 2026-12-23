import type { Metadata } from "next";

import { Suspense } from "react";

import { DashboardDataProvider } from "@/components/dashboard/dashboard-data";
import { AnalyticsView } from "@/components/dashboard/analytics-view";
import { getDashboardData } from "@/lib/dashboard-queries";

export const metadata: Metadata = {
  title: "Analytics | Convena",
  robots: { index: false },
};

async function Content() {
  const data = await getDashboardData();
  return (
    <DashboardDataProvider data={data}>
      <AnalyticsView />
    </DashboardDataProvider>
  );
}

export default function AnalyticsPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-[96rem] animate-pulse rounded-2xl bg-[#F1EAFE]/60" aria-busy="true" />}>
      <Content />
    </Suspense>
  );
}
