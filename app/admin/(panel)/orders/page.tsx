import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminOrders } from "@/components/admin/admin-orders";
import { getAdminOrders } from "@/lib/admin-queries";

export const metadata: Metadata = { title: "Orders | Convena admin" };

async function OrdersContent({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const [{ q }, data] = await Promise.all([searchParams, getAdminOrders()]);
  const initialQuery = (typeof q === "string" ? q : "").slice(0, 100);
  // `key` resets the list when the top-bar search sends a new query.
  return <AdminOrders key={initialQuery} initialQuery={initialQuery} data={data} />;
}

export default function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  return (
    <Suspense fallback={null}>
      <OrdersContent searchParams={searchParams} />
    </Suspense>
  );
}
