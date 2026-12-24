import { Suspense } from "react";

import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { getAdminDashboard } from "@/lib/admin-queries";

async function Content() {
  const data = await getAdminDashboard();
  return <AdminDashboard data={data} />;
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={null}>
      <Content />
    </Suspense>
  );
}
