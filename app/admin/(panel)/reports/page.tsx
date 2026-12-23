import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminReports } from "@/components/admin/admin-reports";
import { getAdminReports } from "@/lib/admin-queries";

export const metadata: Metadata = { title: "Reports | Convena admin" };

async function ReportsContent() {
  const data = await getAdminReports();
  return <AdminReports data={data} />;
}

export default function AdminReportsPage() {
  return (
    <Suspense fallback={null}>
      <ReportsContent />
    </Suspense>
  );
}
