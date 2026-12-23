"use client";

import { useMemo } from "react";
import { Clock, Coins, HandCoins, TrendingUp, Wallet, type LucideIcon } from "lucide-react";

import { computeAnalytics } from "@/lib/analytics-data";
import { formatNaira } from "@/lib/dashboard-data";

import { RangeFilter, useAnalyticsFilters } from "./analytics-filters";
import { useDashboardData } from "./dashboard-data";
import { PayoutForm } from "./payout-form";
import { PayoutHistory } from "./payout-history";
import { PayoutOverview } from "./payout-overview";

export function PayoutsView() {
  const { range } = useAnalyticsFilters();
  const data = useDashboardData();

  // Revenue, fee and earnings follow the date range; the withdrawable balance never does.
  const { revenue, fee, delta } = useMemo(() => {
    const a = computeAnalytics(range, "all", { today: data.today, events: data.events, orders: data.orders, attendees: data.attendees });
    const day = (s: string) => Math.floor(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 86_400_000);
    const lo = day(data.today) - Number(range) + 1;
    const fee = data.orders
      .filter((o) => o.status === "Completed" && day(o.placedAt.slice(0, 10)) >= lo)
      .reduce((n, o) => n + o.fee, 0);
    return { revenue: a.revenue, fee, delta: a.deltas.revenue };
  }, [range, data]);
  const earnings = revenue - fee;
  const feePct = revenue > 0 ? Math.round((fee / revenue) * 100) : null;
  const { available, pending } = data.finance;

  const cards: { label: string; value: string; Icon: LucideIcon; card: string; icon: string; delta?: number | null; note?: string }[] = [
    { label: "Total Revenue", value: formatNaira(revenue), Icon: Coins, card: "bg-[#F1EAFE]", icon: "text-[#6D28F2]", delta },
    { label: feePct === null ? "Convena Fee" : `Convena Fee (${feePct}%)`, value: formatNaira(fee), Icon: Wallet, card: "bg-[#FFEFE6]", icon: "text-[#C2410C]" },
    { label: "Your Earnings", value: formatNaira(earnings), Icon: HandCoins, card: "bg-[#E4F7EE]", icon: "text-[#12A150]" },
    {
      label: "Available for Payout",
      value: formatNaira(available),
      Icon: Clock,
      card: "bg-[#F1EAFE]",
      icon: "text-[#6D28F2]",
      note: pending > 0 ? `${formatNaira(pending)} pending` : undefined,
    },
  ];

  return (
    <div className="mx-auto max-w-[96rem] space-y-6">
      {/* The top bar has no room for this on small screens. */}
      <RangeFilter idPrefix="payouts-page" className="md:hidden" />

      <section aria-label="Earnings summary" className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:max-[1399px]:grid-cols-2 min-[1400px]:grid-cols-4">
        {cards.map(({ label, value, Icon, card, icon, delta: d, note }) => (
          <article key={label} className={`flex items-center gap-4 rounded-2xl p-5 ${card}`}>
            <Icon aria-hidden className={`size-9 shrink-0 ${icon}`} strokeWidth={1.75} />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[#14122B]">{label}</h2>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="whitespace-nowrap text-3xl font-extrabold tracking-tight text-[#14122B] min-[1400px]:text-2xl 2xl:text-3xl">{value}</span>
                {d != null && (
                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${d >= 0 ? "bg-[#D3F2E2] text-[#0B7A3B]" : "bg-[#FFE3E1] text-[#B42318]"}`}>
                    <TrendingUp className="size-3" aria-hidden />
                    <span className="sr-only">{d >= 0 ? "Up" : "Down"} </span>
                    {d >= 0 ? "+" : "−"}
                    {Math.abs(d)}%
                  </span>
                )}
              </p>
              {note && <p className="mt-0.5 text-xs text-[#5B5B70]">{note}</p>}
            </div>
          </article>
        ))}
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <PayoutForm events={data.payoutEvents} accounts={data.bankAccounts} />
        <PayoutOverview revenue={revenue} earnings={earnings} fee={fee} />
      </div>

      <PayoutHistory payouts={data.payouts} accounts={data.bankAccounts} />
    </div>
  );
}
