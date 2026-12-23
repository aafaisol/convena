"use client";

import Link from "next/link";
import { Ticket } from "lucide-react";

import { formatClock, formatNaira, formatShortDate } from "@/lib/dashboard-data";

import { useDashboardData } from "./dashboard-data";

export function RecentSales() {
  const { orders } = useDashboardData();
  const sales = orders.filter((o) => o.status === "Completed").slice(0, 5);

  return (
    <section aria-labelledby="recent-sales-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="recent-sales-title" className="text-lg font-extrabold text-[#14122B]">
          Recent Sales
        </h2>
        {sales.length > 0 && (
          <Link href="/dashboard/orders" className="rounded text-sm font-semibold text-[#6D28F2] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
            View all
          </Link>
        )}
      </div>
      {sales.length === 0 ? (
        <p className="mt-4 rounded-xl bg-[#FBF8FF] px-4 py-8 text-center text-sm text-[#5B5B70]">No sales yet. New ticket purchases will appear here.</p>
      ) : (
        <ul className="mt-4 divide-y divide-[#EFE8FA]">
          {sales.map((sale) => (
            <li key={sale.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6D28F2]">
                <Ticket className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[#14122B]">
                  {sale.ticketType} <span className="font-medium text-[#5B5B70]">× {sale.quantity}</span>
                </p>
                <p className="text-xs text-[#5B5B70]">
                  {sale.buyer} · {formatShortDate(sale.placedAt)}, {formatClock(sale.placedAt)}
                </p>
              </div>
              <p className="shrink-0 text-sm font-extrabold text-[#14122B]">{formatNaira(sale.amount)}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
