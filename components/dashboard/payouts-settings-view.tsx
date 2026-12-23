import { Coins, Landmark, PieChart, Wallet, type LucideIcon } from "lucide-react";

import { formatNaira, INITIAL_AVAILABLE, LIFETIME_REVENUE, payouts, PLATFORM_FEE_RATE } from "@/lib/dashboard-data";

import { BankAccountsCard } from "./bank-accounts-card";
import { PayoutHistory } from "./payout-history";
import { PayoutSettingsCard } from "./payout-settings-card";

export function PayoutsSettingsView() {
  const fee = Math.round(LIFETIME_REVENUE * PLATFORM_FEE_RATE);
  const earnings = LIFETIME_REVENUE - fee;
  const feePct = Math.round(PLATFORM_FEE_RATE * 100);

  const cards: { label: string; value: string; Icon: LucideIcon; card: string; icon: string }[] = [
    { label: "Available for Payout", value: formatNaira(INITIAL_AVAILABLE), Icon: Coins, card: "bg-[#F1EAFE]", icon: "text-[#6D28F2]" },
    { label: "Total Earnings", value: formatNaira(earnings), Icon: Wallet, card: "bg-[#FFEFE6]", icon: "text-[#C2410C]" },
    { label: `Convena Fee (${feePct}%)`, value: formatNaira(fee), Icon: PieChart, card: "bg-[#E4F7EE]", icon: "text-[#12A150]" },
  ];

  return (
    <section aria-labelledby="section-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-4 sm:p-6">
      <div className="flex items-center gap-4">
        <Landmark aria-hidden className="size-10 shrink-0 text-[#6A12B8]" strokeWidth={1.5} />
        <div>
          <h2 id="section-title" className="text-2xl font-extrabold text-[#14122B]">
            Payouts &amp; Bank Details
          </h2>
          <p className="text-[#5B5B70]">Manage how you receive your event earnings.</p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-4 sm:max-[1023px]:grid-cols-3 min-[1360px]:grid-cols-3">
        {cards.map(({ label, value, Icon, card, icon }) => (
          <article key={label} className={`flex items-center gap-3 rounded-2xl p-4 ${card}`}>
            <Icon aria-hidden className={`size-9 shrink-0 ${icon}`} strokeWidth={1.75} />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#14122B]">{label}</h3>
              <p className="mt-1 whitespace-nowrap text-xl font-extrabold 2xl:text-2xl tracking-tight text-[#14122B]">{value}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-4 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <BankAccountsCard />
        <PayoutSettingsCard />
      </div>

      <div className="mt-6">
        <PayoutHistory payouts={payouts} variant="settings" />
      </div>
    </section>
  );
}
