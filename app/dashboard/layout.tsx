import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireOrganizer } from "@/lib/auth/session";
import { getEventOptions } from "@/lib/dashboard-queries";
import { jakarta } from "@/lib/fonts";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Dashboard | Convena",
  description: "Manage your events, tickets and sales.",
  robots: { index: false },
};

// Checked on the server for every request. proxy.ts only checks that someone is signed in; this checks they're an organizer.
async function Guarded({ children }: { children: ReactNode }) {
  await connection();
  const user = await requireOrganizer();
  const eventOptions = await getEventOptions();
  return (
    <DashboardShell eventOptions={eventOptions} user={{ name: user.name, firstName: user.firstName, email: user.email, initials: user.initials }}>
      {children}
    </DashboardShell>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className={cn(jakarta.className)}>
      <Suspense fallback={<div className="min-h-screen bg-[#F8F5FC]" aria-busy="true" />}>
        <Guarded>{children}</Guarded>
      </Suspense>
    </div>
  );
}
