import type { Metadata } from "next";

import { Suspense } from "react";

import { DashboardDataProvider } from "@/components/dashboard/dashboard-data";
import { AttendeesList } from "@/components/dashboard/attendees-list";
import { getDashboardData } from "@/lib/dashboard-queries";

export const metadata: Metadata = {
  title: "Attendees | Convena",
  robots: { index: false },
};

async function Content() {
  const data = await getDashboardData();
  return (
    <DashboardDataProvider data={data}>
      <AttendeesList />
    </DashboardDataProvider>
  );
}

export default function AttendeesPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-[96rem] animate-pulse rounded-2xl bg-[#F1EAFE]/60" aria-busy="true" />}>
      <Content />
    </Suspense>
  );
}
