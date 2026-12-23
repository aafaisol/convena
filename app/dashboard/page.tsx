import { Suspense } from "react";

import { DashboardDataProvider } from "@/components/dashboard/dashboard-data";
import { MyEvents } from "@/components/dashboard/my-events";
import { PerformanceCard } from "@/components/dashboard/performance-card";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { RecentSales } from "@/components/dashboard/recent-sales";
import { StatCards } from "@/components/dashboard/stat-cards";
import { getDashboardData } from "@/lib/dashboard-queries";

async function Content() {
  const data = await getDashboardData();
  return (
    <DashboardDataProvider data={data}>
      <div className="mx-auto max-w-[96rem] space-y-6">
        <StatCards />
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_23rem]">
          <PerformanceCard />
          <QuickActions />
          <MyEvents />
          <RecentSales />
        </div>
      </div>
    </DashboardDataProvider>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-[96rem] animate-pulse rounded-2xl bg-[#F1EAFE]/60" aria-busy="true" />}>
      <Content />
    </Suspense>
  );
}