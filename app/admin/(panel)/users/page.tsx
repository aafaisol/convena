import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminUsers } from "@/components/admin/admin-users";
import { getAdminUsers } from "@/lib/admin-queries";

export const metadata: Metadata = { title: "Users | Convena admin" };

async function UsersContent({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const [{ q }, { users, today }] = await Promise.all([searchParams, getAdminUsers()]);
  const initialQuery = (typeof q === "string" ? q : "").slice(0, 100);
  // `key` resets the list when the top-bar search sends a new query.
  return <AdminUsers key={initialQuery} initialQuery={initialQuery} users={users} today={today} />;
}

export default function AdminUsersPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  return (
    <Suspense fallback={null}>
      <UsersContent searchParams={searchParams} />
    </Suspense>
  );
}
