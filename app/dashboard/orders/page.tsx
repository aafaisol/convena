import type { Metadata } from "next";

import { Suspense } from "react";

import { DashboardDataProvider } from "@/components/dashboard/dashboard-data";
import { OrdersList } from "@/components/dashboard/orders-list";
import { getDashboardData } from "@/lib/dashboard-queries";

export const metadata: Metadata = {
  title: "Orders | Convena",
  robots: { index: false },
};

async function Content() {
  const data = await getDashboardData();
  return (
    <DashboardDataProvider data={data}>
      <OrdersList />
    </DashboardDataProvider>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-[96rem] animate-pulse rounded-2xl bg-[#F1EAFE]/60" aria-busy="true" />}>
      <Content />
    </Suspense>
  );
}
