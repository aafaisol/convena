import type { Metadata } from "next";
import { Suspense } from "react";

import { CheckInStation } from "@/components/dashboard/check-in-station";
import { DashboardDataProvider } from "@/components/dashboard/dashboard-data";
import { getDashboardData } from "@/lib/dashboard-queries";

export const metadata: Metadata = { title: "Check-in | Convena", robots: { index: false } };

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const [data, { slug }] = await Promise.all([getDashboardData(), params]);
  return (
    <DashboardDataProvider data={data}>
      <CheckInStation slug={slug} />
    </DashboardDataProvider>
  );
}

export default function CheckInPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto h-[40rem] max-w-[96rem] animate-pulse rounded-2xl bg-[#F1EAFE]/60" aria-busy="true" />}>
      <Content params={params} />
    </Suspense>
  );
}
