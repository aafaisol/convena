"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";

import type { DashboardEvent } from "@/lib/dashboard-data";
import type { DashboardData } from "@/lib/dashboard-queries";

type Value = DashboardData & { allEvents: DashboardEvent[] };

const Ctx = createContext<Value | null>(null);

/** Hands the organizer's real events, tickets, orders and attendees (read on the server) to the client components on a page. */
export function DashboardDataProvider({ data, children }: { data: DashboardData; children: ReactNode }) {
  const value = useMemo(() => ({ ...data, allEvents: [...data.events, ...data.drafts] }), [data]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDashboardData() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useDashboardData must be used inside DashboardDataProvider");
  return v;
}

/** Like useDashboardData, but returns null on pages that haven't been moved to real data yet. */
export function useOptionalDashboardData() {
  return useContext(Ctx);
}
