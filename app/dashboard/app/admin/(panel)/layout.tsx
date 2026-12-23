import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";

import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/auth/session";
import { jakarta } from "@/lib/fonts";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Admin dashboard | Convena",
  description: "Oversee events, organizers, transactions and platform activity.",
  robots: { index: false, follow: false },
};

// Checked on the server for every request: only an active admin gets in.
async function Guarded({ children }: { children: ReactNode }) {
  await connection();
  const user = await requireAdmin();
  return (
    <AdminShell user={{ name: user.name, firstName: user.firstName, email: user.email, initials: user.initials }}>
      {children}
    </AdminShell>
  );
}

export default function AdminPanelLayout({ children }: { children: ReactNode }) {
  return (
    <div className={cn(jakarta.className)}>
      <Suspense fallback={<div className="min-h-screen bg-[#F8F5FC]" aria-busy="true" />}>
        <Guarded>{children}</Guarded>
      </Suspense>
    </div>
  );
}
